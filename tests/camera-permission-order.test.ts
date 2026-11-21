import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function camera(granted=false,accept=true,canAskAgain=true) {
  const calls:string[]=[];
  const modules:Record<string,unknown>={
    "expo-image-picker":{
      getCameraPermissionsAsync:async()=>({granted,canAskAgain}),
      requestCameraPermissionsAsync:async()=>{calls.push("native-permission");return {granted:accept,canAskAgain:false};},
      launchCameraAsync:async()=>{calls.push("camera");return {canceled:false,assets:[{uri:"file://fixture.jpg"}]};},
      CameraType:{back:"back"},
    },
    "expo-image-manipulator":{},
    "./temporary-photo":{},
    "./photo-consent":{ensurePhotoConsent:async()=>{calls.push("custom-consent");return false;}},
  };
  const exports:any={};
  const code=ts.transpileModule(readFileSync("lib/native-camera.ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  runInNewContext(code,{exports,require:(id:string)=>{
    assert.ok(id in modules,`Unexpected dependency ${id}`);return modules[id];
  }});
  return {client:exports,calls};
}
test("first camera use goes directly to native permission then camera, without custom consent",async()=>{
  const h=camera();assert.equal((await h.client.captureProductPhoto()).status,"captured");
  assert.deepEqual(h.calls,["native-permission","camera"]);
});
test("existing camera permission does not prompt again",async()=>{
  const h=camera(true);await h.client.captureProductPhoto();assert.deepEqual(h.calls,["camera"]);
});
test("denied camera permission never opens the camera",async()=>{
  const h=camera(false,false);assert.equal((await h.client.captureProductPhoto()).status,"denied");
  assert.deepEqual(h.calls,["native-permission"]);
  const blocked=camera(false,false,false);
  assert.equal((await blocked.client.captureProductPhoto()).status,"denied");
  assert.deepEqual(blocked.calls,[]);
});
test("sharing is checked before preparation/upload, and declining prevents both",async()=>{
  for(const accept of [false,true]) {
    const calls:string[]=[];
    const modules:Record<string,unknown>={
      "./query-client":{getApiUrl:()=>"https://example.test"},
      "./native-camera":{prepareProductPhoto:async()=>{calls.push("prepare");return "fixture";}},
      "./device-client":{registerDevice:async()=>{}},
      "./device-id":{getDeviceCredentials:async()=>({deviceId:"fixture",key:"fixture"})},
      "@/shared/cancellation":{throwIfCanceled:()=>{}},
      "./photo-consent":{ensurePhotoConsent:async()=>{calls.push("sharing-consent");return accept;}},
    };
    const exports:any={};
    const code=ts.transpileModule(readFileSync("lib/shopping-client.ts","utf8"),{
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
    }).outputText;
    runInNewContext(code,{exports,require:(id:string)=>modules[id],URL,AbortController,setTimeout,clearTimeout,console:{info:()=>{}},
      fetch:async()=>{calls.push("upload");return {ok:true,json:async()=>({matches:[]})};}});
    if(accept) {
      await exports.identifyPhoto("file://fixture.jpg","US");
      assert.deepEqual(calls,["sharing-consent","prepare","upload"]);
    } else {
      await assert.rejects(exports.identifyPhoto("file://fixture.jpg","US"),/No photo was uploaded/);
      assert.deepEqual(calls,["sharing-consent"]);
    }
  }
});
