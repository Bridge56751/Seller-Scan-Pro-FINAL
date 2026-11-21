import { Pool } from "pg";
import { createHash, timingSafeEqual, randomUUID } from "node:crypto";
import { ReplitConnectors } from "@replit/connectors-sdk";
import type { Request } from "express";
import { DeviceError, readDeviceCredentials } from "./device-customers";
import { forgetBillingCustomer } from "./verify-revenuecat";

const pool = new Pool({ connectionString: process.env.SUPABASE_DATABASE_URL, max: 2,
  connectionTimeoutMillis: 10000, statement_timeout: 10000 });
const connectors = new ReplitConnectors();
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
class BillingDeletionError extends Error {
  constructor(public status: number) { super("Billing deletion unavailable"); }
}

// The tombstone contains only credential proofs and trial usage once completed.
// It is not a replacement customer account and cannot authorize scanning.
export async function requestCustomerDeletion(req: Request) {
  const input = readDeviceCredentials(req);
  const deviceHash = hash(input.deviceId), keyHash = hash(input.key);
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [deviceHash]);
    const previous = await db.query("SELECT * FROM customer_deletions WHERE device_hash=$1", [deviceHash]);
    const active = await db.query("SELECT * FROM device_customers WHERE device_hash=$1 FOR UPDATE", [deviceHash]);
    const row = previous.rows[0] ?? active.rows[0];
    if (!row || !timingSafeEqual(Buffer.from(row.credential_hash, "hex"), Buffer.from(keyHash, "hex")))
      throw new DeviceError(401, "This device could not be authenticated for deletion.");
    if (!previous.rowCount) {
      // Lock against settlement so a successful scan cannot disappear from the trial count.
      const limits = await db.query("SELECT free_successful_scans FROM customer_scan_limits WHERE customer_id=$1 FOR UPDATE", [row.customer_id]);
      await db.query(`INSERT INTO customer_deletions(device_hash,credential_hash,free_scans_used,customer_id,test_customer_id)
        VALUES($1,$2,$3,$4,$5)`, [deviceHash,keyHash,Math.min(5,limits.rows[0]?.free_successful_scans ?? 0),row.customer_id,row.test_customer_id]);
    }
    await db.query("COMMIT");
    return { status: previous.rows[0]?.completed_at ? "complete" : "pending" };
  } catch (error) { await db.query("ROLLBACK").catch(()=>{}); throw error; }
  finally { db.release(); }
}

async function removeBillingCustomer(customerId: string) {
  const project = process.env.REVENUECAT_PROJECT_ID;
  if (!project) throw new Error("Billing deletion is not configured.");
  const response = await connectors.proxy("revenuecat",
    `/v2/projects/${encodeURIComponent(project)}/customers/${encodeURIComponent(customerId)}`,
    { method: "DELETE", signal: AbortSignal.timeout(12000) });
  if (!response.ok && response.status !== 404) throw new BillingDeletionError(response.status);
}

let running = false;
export async function processCustomerDeletions(onlyDeviceHash?: string) {
  if (running) return;
  running = true;
  try {
    // Allow already-authorized provider calls and short-lived photo links to finish.
    const jobs = await pool.query(`SELECT device_hash FROM customer_deletions
      WHERE completed_at IS NULL AND requested_at<now()-interval '5 minutes'
      AND ($1::text IS NULL OR device_hash=$1) LIMIT 20`,[onlyDeviceHash ?? null]);
    for (const job of jobs.rows) {
      const db = await pool.connect();
      try {
        await db.query("BEGIN");
        const locked = await db.query("SELECT * FROM customer_deletions WHERE device_hash=$1 AND completed_at IS NULL FOR UPDATE SKIP LOCKED", [job.device_hash]);
        const row = locked.rows[0];
        if (!row) { await db.query("ROLLBACK"); continue; }
        await removeBillingCustomer(row.customer_id);
        await removeBillingCustomer(row.test_customer_id);
        await db.query("SELECT customer_id FROM device_customers WHERE device_hash=$1 FOR UPDATE",[row.device_hash]);
        const usage = await db.query("SELECT free_successful_scans FROM customer_scan_limits WHERE customer_id=$1 FOR UPDATE", [row.customer_id]);
        await db.query("DELETE FROM device_customers WHERE device_hash=$1", [row.device_hash]);
        await db.query("DELETE FROM legacy_device_allowances WHERE device_hash=$1", [row.device_hash]);
        await db.query(`UPDATE customer_deletions SET customer_id=NULL,test_customer_id=NULL,
          free_scans_used=GREATEST(free_scans_used,$2),completed_at=now() WHERE device_hash=$1`,
          [row.device_hash,Math.min(5,usage.rows[0]?.free_successful_scans ?? 0)]);
        await db.query("COMMIT");
        forgetBillingCustomer(row.customer_id);
        forgetBillingCustomer(row.test_customer_id);
      } catch(error) {
        await db.query("ROLLBACK").catch(()=>{});
        // Never log customer identifiers, credentials, or raw provider responses.
        console.warn("Customer deletion pending; will retry.", error instanceof BillingDeletionError
          ? {provider:"RevenueCat",status:error.status}
          : {reason:"storage_or_connection_failure"});
      }
      finally { db.release(); }
    }
  } finally { running = false; }
}

export function startCustomerDeletionWorker() {
  const run = () => void processCustomerDeletions().catch(()=>console.warn("Customer deletion worker unavailable; will retry."));
  run();
  const timer = setInterval(run, 60000);
  timer.unref();
}

export async function resumeAfterDeletion(req: Request) {
  const input=readDeviceCredentials(req);
  const deviceHash=hash(input.deviceId), keyHash=hash(input.key);
  const db=await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[deviceHash]);
    const result=await db.query("SELECT * FROM customer_deletions WHERE device_hash=$1 FOR UPDATE",[deviceHash]);
    const row=result.rows[0];
    if (!row) {
      // A retry after the successful response was lost must not reset the new account.
      const existing=await db.query("SELECT credential_hash FROM device_customers WHERE device_hash=$1",[deviceHash]);
      if (existing.rows[0]?.credential_hash===keyHash) {
        await db.query("COMMIT");
        return {success:true};
      }
    }
    if (!row || !timingSafeEqual(Buffer.from(row.credential_hash,"hex"),Buffer.from(keyHash,"hex")))
      throw new DeviceError(401,"This device could not be authenticated.");
    if (!row.completed_at) throw new DeviceError(409,"Please wait for deletion to finish.");
    const customerId=`ss_${randomUUID()}`;
    await db.query(`INSERT INTO device_customers(device_hash,credential_hash,customer_id,test_customer_id)
      VALUES($1,$2,$3,$4)`,[deviceHash,keyHash,customerId,`ss_test_${randomUUID()}`]);
    await db.query(`INSERT INTO customer_scan_limits(customer_id,month_start,free_successful_scans)
      VALUES($1,date_trunc('month',now()),$2)`,[customerId,row.free_scans_used]);
    await db.query("DELETE FROM customer_deletions WHERE device_hash=$1",[deviceHash]);
    await db.query("COMMIT");
    return {success:true};
  } catch(error) { await db.query("ROLLBACK").catch(()=>{}); throw error; }
  finally {db.release();}
}
