import test from "node:test";
import assert from "node:assert/strict";
import { removeBillingCustomer } from "../server/services/billing-deletion";
test("billing deletion requires confirmed absence, never an accepted request alone",async()=>{
  const old=process.env.REVENUECAT_DELETION_API_KEY, project=process.env.REVENUECAT_PROJECT_ID;
  process.env.REVENUECAT_DELETION_API_KEY="fixture-only";
  process.env.REVENUECAT_PROJECT_ID="fixture-project";
  try {
    for(const [del,get,expected] of [[200,404,0],[404,404,0],[200,200,202],[403,404,403],[200,503,503]]) {
      const methods:string[]=[];
      const fetcher=(async(_url:any,init:any)=>{
        methods.push(init.method);
        return new Response(null,{status:init.method==="DELETE"?del:get});
      }) as typeof fetch;
      if(expected) await assert.rejects(removeBillingCustomer("fixture",fetcher),(e:any)=>e.status===expected);
      else await removeBillingCustomer("fixture",fetcher);
      assert.deepEqual(methods,del===403?["DELETE"]:["DELETE","GET"]);
    }
  } finally {
    if(old===undefined)delete process.env.REVENUECAT_DELETION_API_KEY;else process.env.REVENUECAT_DELETION_API_KEY=old;
    if(project===undefined)delete process.env.REVENUECAT_PROJECT_ID;else process.env.REVENUECAT_PROJECT_ID=project;
  }
});
