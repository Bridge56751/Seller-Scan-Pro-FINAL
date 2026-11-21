import test from "node:test";
import assert from "node:assert/strict";
import { paywallRetryDelay, loadPaywallWithTimeout } from "../shared/paywall-retry";

test("paywall metadata retry backs off and keeps retrying at a bounded interval", () => {
  assert.deepEqual([1,2,3,4,5,6,100].map(paywallRetryDelay),[2000,4000,8000,16000,30000,30000,30000]);
  assert.equal(paywallRetryDelay(0),2000);
});

test("stalled store metadata times out; a subsequent load can succeed", async () => {
  let finishLate!: (value: string) => void;
  await assert.rejects(loadPaywallWithTimeout(() => new Promise<string>(resolve => { finishLate=resolve; }), 10), /longer than expected/);
  assert.equal(await loadPaywallWithTimeout(async () => "current plan", 100), "current plan");
  finishLate("outdated plan");
});

test("metadata errors propagate for retry and valid plans are preserved", async () => {
  await assert.rejects(loadPaywallWithTimeout(async()=>{throw new Error("offline");}),/offline/);
  const plan = {price:"$4.99"};
  assert.equal(await loadPaywallWithTimeout(async()=>plan),plan);
});
