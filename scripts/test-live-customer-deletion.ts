// Explicit integration check: creates and removes its own disposable records only.
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { Pool } from "pg";
import type { Request } from "express";
import { authenticateDevice } from "../server/services/device-customers";
import { requestCustomerDeletion, processCustomerDeletions } from "../server/services/customer-deletion";
import { removeBillingCustomer } from "../server/services/billing-deletion";
import assert from "node:assert/strict";

async function main() {
  const db=new Pool({connectionString:process.env.SUPABASE_DATABASE_URL,max:1});
  const device=`live_deletion_${randomUUID()}`, secret=randomBytes(32).toString("hex");
  const hash=createHash("sha256").update(device).digest("hex");
  const req={get:(name:string)=>name==="x-device-id"?device:name==="x-device-key"?secret:undefined} as Request;
  const key=process.env.REVENUECAT_DELETION_API_KEY;
  const project=process.env.REVENUECAT_PROJECT_ID;
  if(!key||!project)throw new Error("Deletion configuration missing");
  const base=`https://api.revenuecat.com/v2/projects/${encodeURIComponent(project)}/customers`;
  const call=(suffix:string,method="GET",body?:unknown)=>fetch(base+suffix,{
    method,headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
    ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000),
  });
  const created:string[]=[];
  try {
    const identity=await authenticateDevice(req,true);
    for(const id of [identity.customer_id,identity.test_customer_id]) {
      assert.equal((await call(`/${id}`)).status,404,"Fresh fixture unexpectedly exists or read permission failed");
      const added=await call("","POST",{id});
      assert.equal(added.status,201,`Provider creation failed (${added.status})`);
      created.push(id);
      assert.equal((await call(`/${id}`)).status,200);
    }
    console.log("Live RevenueCat: two disposable customer profiles created and confirmed present.");
    await db.query("INSERT INTO customer_scan_limits(customer_id,month_start,free_successful_scans) VALUES($1,now(),5)",[identity.customer_id]);
    await db.query("INSERT INTO scan_search_permits(id,customer_id,expires_at) VALUES($1,$2,now()+interval '5 minutes')",[randomUUID(),identity.customer_id]);
    assert.equal((await requestCustomerDeletion(req)).status,"pending");
    // Only this fixture is aged; no real request skips its waiting period.
    await db.query("UPDATE customer_deletions SET requested_at=now()-interval '6 minutes' WHERE device_hash=$1",[hash]);
    for(let n=0;n<8;n++) {
      await processCustomerDeletions(hash);
      if((await requestCustomerDeletion(req)).status==="complete")break;
      await new Promise(r=>setTimeout(r,2000));
    }
    assert.equal((await requestCustomerDeletion(req)).status,"complete","Provider deletion has not completed");
    for(const id of created)assert.equal((await call(`/${id}`)).status,404,"Provider still has the fixture");
    console.log("Live RevenueCat: both deleted profiles now return 404.");
    const rows=await db.query(`SELECT
      (SELECT count(*)::int FROM device_customers WHERE device_hash=$1) AS customers,
      (SELECT count(*)::int FROM customer_scan_limits WHERE customer_id=$2) AS limits,
      (SELECT count(*)::int FROM scan_search_permits WHERE customer_id=$2) AS permits`,[hash,identity.customer_id]);
    assert.deepEqual(rows.rows[0],{customers:0,limits:0,permits:0});
    const retained=(await db.query("SELECT free_scans_used,customer_id,test_customer_id FROM customer_deletions WHERE device_hash=$1",[hash])).rows[0];
    assert.deepEqual(retained,{free_scans_used:5,customer_id:null,test_customer_id:null});
    console.log("Live Supabase: customer, limits and permits removed; minimal five-used trial record retained.");
  } finally {
    for(const id of created) {
      try {await removeBillingCustomer(id);}
      catch {console.error("Disposable provider fixture cleanup pending.");process.exitCode=1;}
    }
    await db.query("DELETE FROM device_customers WHERE device_hash=$1",[hash]);
    await db.query("DELETE FROM customer_deletions WHERE device_hash=$1",[hash]);
    await db.end();
  }
}
main().catch(error=>{
  // Assertions contain statuses only; never print connection/provider response data.
  console.error(error instanceof assert.AssertionError?error.message:"Live deletion check failed; no existing customers were targeted.");
  process.exitCode=1;
});
