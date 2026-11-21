import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const {portableLockfile}=createRequire(import.meta.url)("../scripts/prepare-external-install.cjs");
test("external installation rewrites only internal URLs without changing versions or integrity",()=>{
  const original={lockfileVersion:3,packages:{
    "":{dependencies:{"react-native-purchases":"10.3.0"}},
    "node_modules/example":{version:"1.2.3",resolved:"http://package-firewall.replit.internal/npm/@scope/example/-/example-1.2.3.tgz",integrity:"sha512-example"},
    "node_modules/other":{version:"2.0.0",resolved:"https://registry.npmjs.org/other/-/other-2.0.0.tgz"},
  }};
  const result=JSON.parse(portableLockfile(JSON.stringify(original)));
  assert.equal(result.packages["node_modules/example"].resolved,"https://registry.npmjs.org/@scope/example/-/example-1.2.3.tgz");
  assert.equal(result.packages["node_modules/example"].integrity,"sha512-example");
  assert.equal(result.packages["node_modules/example"].version,"1.2.3");
  assert.deepEqual(result.packages[""],original.packages[""]);
  assert.deepEqual(result.packages["node_modules/other"],original.packages["node_modules/other"]);
  assert.equal(portableLockfile(JSON.stringify(result)),portableLockfile(JSON.stringify(original)));
});
