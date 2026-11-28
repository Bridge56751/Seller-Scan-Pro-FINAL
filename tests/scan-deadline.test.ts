import test from "node:test";
import assert from "node:assert/strict";
import { scheduleScanDeadline, SCAN_SLOW_NOTICE_MS, SCAN_FAIL_MS } from "../shared/scan-deadline";

test("shows the weak-connection notice at 10s and fails at 20s", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events: string[] = [];
  scheduleScanDeadline({ onSlow: () => events.push("slow"), onFail: () => events.push("fail") });
  t.mock.timers.tick(SCAN_SLOW_NOTICE_MS - 1);
  assert.deepEqual(events, []);
  t.mock.timers.tick(1);
  assert.deepEqual(events, ["slow"]);
  t.mock.timers.tick(SCAN_FAIL_MS - SCAN_SLOW_NOTICE_MS);
  assert.deepEqual(events, ["slow", "fail"]);
});

test("a finished or canceled scan never shows the notice or fails", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events: string[] = [];
  const stop = scheduleScanDeadline({ onSlow: () => events.push("slow"), onFail: () => events.push("fail") });
  t.mock.timers.tick(5_000);
  stop();
  t.mock.timers.tick(SCAN_FAIL_MS);
  assert.deepEqual(events, []);
});
