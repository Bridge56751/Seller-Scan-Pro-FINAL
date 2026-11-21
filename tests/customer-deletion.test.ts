import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { Pool } from "pg";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import type { AddressInfo } from "node:net";
import { ReplitConnectors } from "@replit/connectors-sdk";
import deviceRouter from "../server/routes/device";
import { processCustomerDeletions } from "../server/services/customer-deletion";
import { reserveScan } from "../server/services/scan-rate-limits";

test("deletion requires credentials, retries provider failure, cascades records, and preserves trial on return",async t=>{
  let fail=true;
  const calls:string[]=[];
  const removeCustomer=async(id:string)=>{
    calls.push(id);
    if (fail) throw new Error("Simulated provider outage");
  };
  t.mock.method(ReplitConnectors.prototype,"proxy",async(_service:string,path:string,init:any)=>{
    if(init.method==="DELETE") {
      calls.push(path);
      return new Response(null,{status:fail ? 503 : 404});
    }
    return new Response(null,{status:404});
  });
  const db=new Pool({connectionString:process.env.SUPABASE_DATABASE_URL});
  const device=`deletion_${randomUUID()}`,key=randomBytes(32).toString("hex");
  const hash=createHash("sha256").update(device).digest("hex");
  const app=express(); app.use(deviceRouter);
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(r=>server.once("listening",r));
  const origin=`http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const post=(path:string,secret=key)=>fetch(`${origin}/api/device/${path}`,{method:"POST",
    headers:{"X-Device-Id":device,"X-Device-Key":secret}});
  try {
    const registered=await (await post("register")).json();
    await db.query(`INSERT INTO customer_scan_limits(customer_id,month_start,free_successful_scans)
      VALUES($1,now(),5)`,[registered.customerId]);
    await db.query("INSERT INTO scan_search_permits(id,customer_id,expires_at) VALUES($1,$2,now()+interval '5 minutes')",[randomUUID(),registered.customerId]);
    await db.query("INSERT INTO free_scan_reservations(id,customer_id,expires_at) VALUES($1,$2,now()+interval '5 minutes')",[randomUUID(),registered.customerId]);
    await db.query("INSERT INTO legacy_device_allowances(device_hash,scan_count) VALUES($1,5)",[hash]);
    const counts = async () => {
      const result = await db.query(`SELECT
        (SELECT count(*)::int FROM device_customers WHERE device_hash=$1) AS customers,
        (SELECT count(*)::int FROM customer_scan_limits WHERE customer_id=$2) AS limits,
        (SELECT count(*)::int FROM scan_search_permits WHERE customer_id=$2) AS permits,
        (SELECT count(*)::int FROM free_scan_reservations WHERE customer_id=$2) AS reservations,
        (SELECT count(*)::int FROM legacy_device_allowances WHERE device_hash=$1) AS legacy`,
        [hash,registered.customerId]);
      return result.rows[0];
    };
    assert.deepEqual(await counts(),{customers:1,limits:1,permits:1,reservations:1,legacy:1});
    console.log("Disposable Supabase fixture before deletion:",await counts());
    assert.equal((await post("delete-information","0".repeat(64))).status,401);
    assert.equal((await db.query("SELECT 1 FROM customer_deletions WHERE device_hash=$1",[hash])).rowCount,0);
    assert.equal((await (await post("delete-information")).json()).status,"pending");
    assert.equal((await post("register")).status,403);
    await assert.rejects(reserveScan(registered.customerId,false,undefined,"barcode"),(e:any)=>e.code==="CUSTOMER_DELETED");
    assert.equal((await post("resume-after-deletion")).status,409);
    // Scoped processing can never touch another customer's deletion job.
    await processCustomerDeletions(hash,removeCustomer);
    assert.equal(calls.length,0);
    await db.query("UPDATE customer_deletions SET requested_at=now()-interval '6 minutes' WHERE device_hash=$1",[hash]);
    await processCustomerDeletions(hash,removeCustomer);
    assert.equal((await (await post("delete-information")).json()).status,"pending");
    assert.equal((await db.query("SELECT 1 FROM device_customers WHERE device_hash=$1",[hash])).rowCount,1);
    fail=false;
    await processCustomerDeletions(hash,removeCustomer);
    assert.equal((await (await post("delete-information")).json()).status,"complete");
    assert.equal((await db.query("SELECT 1 FROM device_customers WHERE device_hash=$1",[hash])).rowCount,0);
    assert.equal((await db.query("SELECT 1 FROM scan_search_permits WHERE customer_id=$1",[registered.customerId])).rowCount,0);
    const retained=(await db.query("SELECT * FROM customer_deletions WHERE device_hash=$1",[hash])).rows[0];
    assert.equal(retained.customer_id,null);
    assert.equal(retained.test_customer_id,null);
    assert.equal(retained.free_scans_used,5);
    assert.deepEqual(await counts(),{customers:0,limits:0,permits:0,reservations:0,legacy:0});
    assert.ok(retained.completed_at);
    console.log("Disposable Supabase fixture after deletion:",await counts());
    console.log("Anti-abuse record: retained; free scans used: 5; customer IDs cleared.");
    assert.equal((await post("resume-after-deletion","0".repeat(64))).status,401);
    assert.equal((await post("resume-after-deletion")).status,200);
    assert.equal((await post("resume-after-deletion")).status,200);
    const returned=await (await post("register")).json();
    assert.notEqual(returned.customerId,registered.customerId);
    assert.equal((await (await post("status")).json()).freeScansLeft,0);
  } finally {
    await new Promise<void>(r=>server.close(()=>r()));
    await db.query("DELETE FROM device_customers WHERE device_hash=$1",[hash]);
    await db.query("DELETE FROM customer_deletions WHERE device_hash=$1",[hash]);
    await db.query("DELETE FROM legacy_device_allowances WHERE device_hash=$1",[hash]);
    await db.end();
  }
});
