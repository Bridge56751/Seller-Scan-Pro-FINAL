import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function harness(initial: Record<string,string> = {}) {
  const stored = new Map(Object.entries(initial));
  const writes: string[]=[];
  const exports: any={};
  const modules: Record<string,unknown> = {
    "react-native":{Platform:{OS:"ios"}},
    "expo-crypto":{randomUUID:()=>"12345678-1234-1234-1234-123456789abc"},
    "expo-secure-store":{
      getItemAsync:async(key:string)=>stored.get(key)??null,
      setItemAsync:async(key:string,value:string)=>{writes.push(key);stored.set(key,value);},
    },
    "@react-native-async-storage/async-storage":{default:{}},
  };
  const source=ts.transpileModule(readFileSync("lib/device-id.ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  runInNewContext(source,{exports,require:(name:string)=>modules[name]});
  return {stored,writes,get:exports.getDeviceCredentials};
}
test("new identities are saved atomically and concurrent calls reuse the same pair", async()=>{
  const h=harness();
  const [a,b]=await Promise.all([h.get(),h.get()]);
  assert.equal(a.deviceId,b.deviceId);
  assert.equal(a.key,b.key);
  assert.deepEqual(h.writes,["seller_scan_device_identity_v2"]);
});
test("intact legacy credentials migrate without changing customer identity",async()=>{
  const h=harness({seller_scan_device_id:"dev-existing-id",seller_scan_device_credential:"a".repeat(64)});
  const result=await h.get();
  assert.equal(result.deviceId,"dev-existing-id");
  assert.equal(result.key,"a".repeat(64));
  assert.ok(h.stored.has("seller_scan_device_identity_v2"));
});
test("bundled identity survives loss of a legacy key",async()=>{
  const h=harness({
    seller_scan_device_id:"dev-existing-id",
    seller_scan_device_identity_v2:JSON.stringify({deviceId:"dev-existing-id",key:"b".repeat(64)}),
  });
  assert.equal((await h.get()).key,"b".repeat(64));
  assert.equal(h.writes.length,0);
});
test("legacy partial loss does not overwrite server credentials or reset free scans",async()=>{
  const h=harness({seller_scan_device_id:"dev-existing-id"});
  await assert.rejects(h.get(),/credentials are incomplete/);
  await assert.rejects(h.get(),/credentials are incomplete/);
  assert.equal(h.writes.length,0);
});
