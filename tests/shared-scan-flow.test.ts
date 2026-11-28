import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { Pool } from "pg";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import type { AddressInfo } from "node:net";
import { ReplitConnectors } from "@replit/connectors-sdk";
import shopping from "../server/routes/shopping";
import deviceRouter from "../server/routes/device";

test("HTTP barcode flow counts only visible results, recovers abandonment, then paywalls after five successes",async t=>{
  t.mock.method(ReplitConnectors.prototype,"proxy",async()=>new Response(null,{status:404}));
  const db=new Pool({connectionString:process.env.SUPABASE_DATABASE_URL});
  const device=`flow_${randomUUID()}`, key=randomBytes(32).toString("hex");
  const app=express();
  app.use("/api/shopping",shopping);
  app.use(express.json(),deviceRouter);
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(r=>server.once("listening",r));
  const origin=`http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const original=global.fetch;
  let approved=false;
  let providerCalls=0;
  global.fetch=async(url,init)=>{
    const host=new URL(String(url)).hostname;
    if(host==="api.barcodelookup.com") {
      providerCalls++;
      return Response.json({products:[{barcode_number:"036000291452",title:"Water bottle"}]});
    }
    if(host==="www.searchapi.io") {
      providerCalls++;
      if (new URL(String(url)).searchParams.get("engine") === "google") {
        return Response.json({organic_results:[{title:"Water bottle",source:"Fixture",snippet:"Buy now for $10.00",
          link:approved?"https://www.ebay.com/itm/test":"https://www.temu.com/test"}]});
      }
      return Response.json({shopping_results:[{title:"Water bottle",seller:"Fixture",price:"$10",
        extracted_price:10,product_link:approved?"https://www.ebay.com/itm/test":"https://www.temu.com/test"}]});
    }
    return original(url,init);
  };
  const post=(path:string,body:unknown={},permit?:string)=>original(`${origin}${path}`,{
    method:"POST",headers:{"Content-Type":"application/json","X-Device-Id":device,"X-Device-Key":key,
      ...(permit?{"X-Scan-Permit":permit}:{})},body:JSON.stringify(body),
  });
  const barcode=()=>post("/api/shopping/barcode",{barcode:"036000291452"});
  const status=async()=> (await post("/api/device/status")).json();
  // Free scans settle right after the results reach the phone, so allow a moment.
  const freeLeft=async(expected:number)=>{
    let left;
    for(let n=0;n<30;n++){ left=(await status()).freeScansLeft; if(left===expected) break; await new Promise(r=>setTimeout(r,50)); }
    return left;
  };
  try {
    assert.equal((await post("/api/device/register")).status,200);
    const first=await barcode();
    assert.equal(first.status,200);
    const token=(await first.json()).scanPermit;
    const hidden=await post("/api/shopping/search",{query:"Water bottle",country:"US"},token);
    assert.equal(hidden.status,200);
    assert.equal((await hidden.json()).offers.length,0);
    assert.equal((await status()).freeScansLeft,5);
    const abandoned=(await (await barcode()).json()).scanPermit;
    assert.equal((await post("/api/device/abandon-scan",{},abandoned)).status,200);
    assert.equal((await status()).freeScansLeft,5);
    assert.equal((await post("/api/shopping/search",{query:"Water bottle",country:"US"},abandoned)).status,409);
    // Unlisted stores now count as visible barcode results, but not photo results above.
    for(let n=1;n<=5;n++) {
      const identified=await barcode();
      assert.equal(identified.status,200);
      const permit=(await identified.json()).scanPermit;
      const result=await post("/api/shopping/search",{query:"Water bottle",country:"US",source:"barcode"},permit);
      assert.equal(result.status,200);
      assert.equal((await result.json()).offers.length,1);
      assert.equal(await freeLeft(5-n),5-n);
    }
    const before=providerCalls;
    await freeLeft(0);
    assert.equal((await barcode()).status,402);
    assert.equal(providerCalls,before);
  } finally {
    global.fetch=original;
    await new Promise<void>(r=>server.close(()=>r()));
    await db.query("DELETE FROM device_customers WHERE device_hash=$1",[createHash("sha256").update(device).digest("hex")]);
    await db.end();
  }
});
