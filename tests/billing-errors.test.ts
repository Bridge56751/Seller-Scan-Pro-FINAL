import test from "node:test";
import assert from "node:assert/strict";
import { isPurchaseCancelled, isReceiptSyncError } from "../shared/billing-errors";

test("Apple receipt errors are recoverable by syncing, not cancellations", () => {
  for (const error of [{ code: "8" }, { code: "9" }, { errorCode: 8 }]) {
    assert.equal(isReceiptSyncError(error), true);
    assert.equal(isPurchaseCancelled(error), false);
  }
  for (const error of [null, { code: "1" }, { code: "2" }, { code: "20" }, new Error("network")]) {
    assert.equal(isReceiptSyncError(error), false);
  }
});

test("Native and Web Test Store cancellations are recognized", () => {
  for (const error of [{ userCancelled: true }, { code: "1" }, { code: 1, userCancelled: false }, { errorCode: 1 }, { errorCode: "1" }]) {
    assert.equal(isPurchaseCancelled(error), true);
  }
});
test("Provider failures and unrecognized errors are not dismissed as cancellations", () => {
  for (const error of [null, undefined, "cancelled", { errorCode: 2 }, { code: "2" }, new Error("network"), { userCancelled: false }]) {
    assert.equal(isPurchaseCancelled(error), false);
  }
});
