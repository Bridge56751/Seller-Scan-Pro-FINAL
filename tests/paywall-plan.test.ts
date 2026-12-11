import test from "node:test";
import assert from "node:assert/strict";
import * as paywallPlan from "../shared/paywall-plan";
const { selectProPackages, buildPaywallPlan, annualSavingsPercent } = paywallPlan;
import { isPurchaseCancelled, isReceiptSyncError } from "../shared/billing-errors";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function offering(testMode=false) {
  return {current:{identifier:"200",
    monthly:{packageType:"MONTHLY",product:{identifier:testMode?"monthly":"222",priceString:"€12,49",price:12.49,currencyCode:"EUR"}},
    annual:{packageType:"ANNUAL",product:{identifier:testMode?"yearly":"333",priceString:"€99,99",price:99.99,currencyCode:"EUR",pricePerMonthString:"€8,33"}}}};
}
test("Paywall picks plans by package type, not hardcoded product IDs",()=>{
  assert.equal(selectProPackages(offering(),false).monthly.product.priceString,"€12,49");
  assert.equal(selectProPackages(offering(),false).annual.product.identifier,"333");
  assert.equal(selectProPackages(offering(true),true).annual.product.identifier,"yearly");
  assert.throws(()=>selectProPackages(offering(true),false));
  assert.throws(()=>selectProPackages(offering(),true));
  assert.throws(()=>selectProPackages({current:{availablePackages:[offering().current.monthly]}},false));
  assert.throws(()=>selectProPackages({current:{...offering().current,monthly:{...offering().current.monthly,packageType:"ANNUAL"}}},false));
  const monthlyOnly={current:{monthly:offering().current.monthly}};
  assert.equal(selectProPackages(monthlyOnly,false).annual,null);
  // Monthly-only is shown but flagged so the screen keeps retrying for Yearly.
  assert.equal(buildPaywallPlan(monthlyOnly,false).complete,false);
  assert.deepEqual(buildPaywallPlan(monthlyOnly,false).options.map(o=>o.kind),["monthly"]);
  assert.equal(buildPaywallPlan(offering(),false).complete,true);
});
test("Yearly is listed first with an honest, rounded-down saving",()=>{
  const plan=buildPaywallPlan(offering(),false);
  assert.deepEqual(plan.options.map(o=>o.kind),["annual","monthly"]);
  assert.equal(plan.options[0].savingsPercent,33);
  assert.equal(plan.options[0].pricePerMonth,"€8,33");
  assert.equal(annualSavingsPercent({price:4.99,currencyCode:"USD"},{price:59.88,currencyCode:"USD"}),null);
  assert.equal(annualSavingsPercent({price:4.99,currencyCode:"USD"},{price:39.99,currencyCode:"EUR"}),null);
  assert.equal(annualSavingsPercent({price:4.99,currencyCode:"USD"},{price:39.99,currencyCode:"USD"}),33);
});

function clientHarness(testMode=false) {
  let buys=0;
  let restored=0;
  let cancelled=false;
  let failure:any=null;
  let lastBought:string|null=null;
  let syncs=0;
  let offerings:any=offering(testMode);
  const RC={
    configure:async()=>{},getAppUserID:async()=>"live-id",logIn:async()=>{},
    getOfferings:async()=>offerings,
    purchasePackage:async(pkg:any)=>{
      buys++;
      lastBought=pkg.product.identifier;
      await new Promise(r=>setTimeout(r,5));
      if(cancelled) throw {code:"1"};
      if(failure) throw failure;
      return {customerInfo:{entitlements:{active:{}}}};
    },
    restorePurchases:async()=>{restored++;return {entitlements:{active:{}}};},
    syncPurchases:async()=>{syncs++;},
  };
  const modules:Record<string,unknown>={
    "react-native":{Platform:{OS:testMode?"web":"ios"}},
    "./query-client":{getApiUrl:()=>"https://example.com"},
    "expo/fetch":{fetch:async()=>Response.json({apiKey:testMode?"test_fixture":"appl_fixture",mode:testMode?"test":"native"})},
    "expo-constants":{__esModule:true,default:{executionEnvironment:testMode?"store":"standalone"},ExecutionEnvironment:{StoreClient:"store"}},
    "./device-client":{registerDevice:async()=>({customerId:"live-id",testCustomerId:"test-id"}),getVerifiedTestStatus:async()=>({hasTestAccess:false})},
    "@/shared/billing-errors":{isPurchaseCancelled,isReceiptSyncError},
    "@/shared/paywall-plan":paywallPlan,
    "react-native-purchases":{__esModule:true,default:RC},
  };
  const exports:any={};
  const code=ts.transpileModule(readFileSync("lib/revenuecat.ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  runInNewContext(code,{exports,require:(id:string)=>{if(!(id in modules))throw Error(id);return modules[id];},
    __DEV__:testMode,URL,AbortSignal,console});
  return {client:exports,buys:()=>buys,restores:()=>restored,syncs:()=>syncs,lastBought:()=>lastBought,fail:(value:any)=>{failure=value;},
    cancel:()=>{cancelled=true;},setOfferings:(value:any)=>{offerings=value;}};
}

test("Native purchase initializes, uses the displayed plan, and rejects double taps",async()=>{
  const h=clientHarness();
  const plan=await h.client.loadProPaywallPlan();
  assert.equal(plan.options[1].price,"€12,49");
  assert.equal(plan.mode,"native");
  const yearly=plan.options[0].productId;
  const [first,second]=await Promise.all([h.client.purchaseSubscription(yearly),h.client.purchaseSubscription(yearly)]);
  assert.equal(first.success,true);
  assert.equal(h.lastBought(),"333");
  assert.equal(second.success,false);
  assert.equal(h.buys(),1);
});
test("Native cancellation is neutral and unavailable plans never purchase",async()=>{
  const h=clientHarness();
  h.cancel();
  assert.equal((await h.client.purchaseSubscription("222")).error,"cancelled");
  h.setOfferings({current:null});
  assert.equal((await h.client.purchaseSubscription("222")).success,false);
  assert.equal(h.buys(),1);
});
test("Native restore initializes without needing to load the paywall price",async()=>{
  const h=clientHarness();
  assert.equal((await h.client.restorePurchases()).success,true);
  assert.equal(h.restores(),1);
});
test("Preview plan stays in Test Store and cannot invoke native purchase",async()=>{
  const h=clientHarness(true);
  assert.equal((await h.client.loadProPaywallPlan()).mode,"test");
  assert.equal((await h.client.purchaseSubscription("monthly")).success,false);
  assert.equal(h.buys(),0);
});
test("Apple receipt errors sync once and stay pending instead of buying again",async()=>{
  const h=clientHarness();
  h.fail({code:"8",message:"The receipt is not valid."});
  const result=await h.client.purchaseSubscription("222");
  assert.equal(result.success,false);
  assert.equal(result.pending,true);
  assert.match(result.error,/do not need to buy again/);
  assert.equal(h.syncs(),1);
  assert.equal(h.buys(),1);
});
