import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import shopping from "../server/routes/shopping";

test("unauthenticated requests are rejected before provider work and rate limited separately", async () => {
  const app=express();
  app.use("/api/shopping",shopping);
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(resolve=>server.once("listening",resolve));
  const root=`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/shopping`;
  try {
    for(let n=0;n<31;n++) {
      const route=["barcode","identify","search","compare"][n%4];
      const response=await fetch(`${root}/${route}`,{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:""}),
      });
      assert.equal(response.status,n<30?401:429);
    }
    assert.equal((await fetch(`${root}/photo/not-a-token`)).status,404);
  } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
});
