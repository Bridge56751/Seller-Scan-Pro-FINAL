import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function setup() {
  const storage=new Map<string,string>();
  let purchases=0, verified=false;
  let purchaseResult: {success:boolean;error?:string;pending?:boolean}={success:true};
  function mount() {
    const hooks:any[]=[]; let index=0;
    const exports:any={};
    const modules:Record<string,unknown>={
      react:{
        createContext:()=>({Provider:"provider"}), useEffect:()=>{},
        useCallback:(fn:unknown)=>fn,
        useRef:(value:unknown)=>hooks[index++]??={current:value},
        useState:(value:unknown)=>{const slot=index++;if(!(slot in hooks))hooks[slot]=value;return [hooks[slot],(next:unknown)=>{hooks[slot]=next;}];},
      },
      "react/jsx-runtime":{jsx:(_type:unknown,props:unknown)=>props},
      "react-native":{AppState:{currentState:"active"}},
      "@react-native-async-storage/async-storage":{__esModule:true,default:{
        getItem:async(k:string)=>storage.get(k)??null,
        setItem:async(k:string,v:string)=>{storage.set(k,v);},
        removeItem:async(k:string)=>{storage.delete(k);},
      }},
      "./device-id":{getDeviceId:async()=>"device"},
      "./device-client":{registerDevice:async()=>({customerId:"customer"}),getVerifiedStatus:async()=>({isPaid:verified,hasTestScanAccess:false})},
      "./revenuecat":{
        configureRevenueCat:async()=>true,
        purchaseSubscription:async()=>{purchases++;return purchaseResult;},
        restorePurchases:async()=>({success:true,isPro:verified}),
      },
      "@/shared/billing-confirmation":{
        confirmPurchaseAccess:(read:()=>Promise<unknown>)=>read(),
        hasVerifiedScanAccess:(value:any)=>value.isPaid||value.hasTestScanAccess,
      },
    };
    const source=ts.transpileModule(readFileSync("lib/auth-context.tsx","utf8"),{
      compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022},
    }).outputText;
    runInNewContext(source,{exports,require:(name:string)=>modules[name],setInterval,clearInterval});
    return ()=>{index=0;return exports.AuthProvider({children:null}).value;};
  }
  return {mount,storage,get purchases(){return purchases;},setVerified:(value:boolean)=>{verified=value;},setResult:(value:typeof purchaseResult)=>{purchaseResult=value;}};
}
test("restart after a purchase retries verification, not the purchase sheet",async()=>{
  const h=setup();
  const first=h.mount();
  assert.equal((await first().purchaseSubscription()).success,false);
  assert.equal(h.purchases,1);
  const restarted=h.mount();
  assert.equal((await restarted().purchaseSubscription()).success,false);
  assert.equal(h.purchases,1);
  h.setVerified(true);
  assert.equal((await restarted().verifyPurchase()).success,true);
  assert.equal(h.storage.size,0);
});
test("canceled purchases allow retry; deferred Apple transactions remain protected",async()=>{
  const h=setup(), view=h.mount();
  h.setResult({success:false,error:"cancelled"});
  await view().purchaseSubscription();
  assert.equal(h.storage.size,0);
  h.setResult({success:false,pending:true,error:"Awaiting approval"});
  await view().purchaseSubscription();
  assert.equal(h.storage.size,1);
  await h.mount()().purchaseSubscription();
  assert.equal(h.purchases,2);
});
test("a receipt error unlocks immediately when the server already sees the subscription",async()=>{
  const h=setup(), view=h.mount();
  h.setResult({success:false,pending:true,error:"Apple is still confirming this purchase."});
  h.setVerified(true);
  assert.equal((await view().purchaseSubscription()).success,true);
  assert.equal(h.storage.size,0);
  assert.equal(h.purchases,1);
});
