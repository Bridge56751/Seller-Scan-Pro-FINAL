import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { throwIfCanceled } from "../shared/cancellation";
import { photoSearchQueries } from "../shared/photo-search-query";
import { normalizeBarcode } from "../shared/barcode";

// Run the real mobile modules with native I/O and hooks replaced, not their logic.
function load(path: string, modules: Record<string, unknown>) {
  const exports = {};
  const code = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(code, { exports, require: (name: string) => {
    if (!(name in modules)) throw new Error(`Missing test module ${name}`);
    return modules[name];
  }, AbortController, console, setTimeout, clearTimeout, URL, Date, Error, TypeError, fetch: (...args: Parameters<typeof fetch>) => fetch(...args) });
  return exports as any;
}
function deferred<T = any>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
function sessionHarness() {
  const hooks: any[] = [];
  let index = 0;
  const identified: ReturnType<typeof deferred>[] = [];
  const barcodes: ReturnType<typeof deferred>[] = [];
  const searched: ReturnType<typeof deferred>[] = [];
  const signals: AbortSignal[] = [];
  const saved: any[] = [];
  const deadlines: { onSlow: () => void; onFail: () => void; stopped: boolean }[] = [];
  const module = load("lib/scan-session.tsx", {
    react: {
      createContext: () => ({ Provider: "provider" }),
      useEffect: () => {},
      useRef: (value: unknown) => hooks[index++] ??= { current: value },
      useState: (value: unknown) => {
        const key = index++;
        if (!(key in hooks)) hooks[key] = value;
        return [hooks[key], (next: any) => { hooks[key] = typeof next === "function" ? next(hooks[key]) : next; }];
      },
    },
    "react/jsx-runtime": { jsx: (_type: unknown, props: unknown) => props },
    "react-native": { Platform: { OS: "ios" } },
    "./native-camera": { captureProductPhoto: async () => ({ status: "captured", uri: "file:///photo.jpg" }) },
    "./barcode-review": { recordSuccessfulScan: async () => {} },
    "./auth-context": { useAuth: () => ({ refreshDevice: async () => null }) },
    "./scan-recovery": { rememberBarcodePermit: async () => {}, clearBarcodePermit: async () => {}, recoverBarcodePermit: async () => {} },
    "@/shared/barcode-review": { isReviewEligibleScan: () => false },
    "./shopping-client": {
      identifyBarcode: (_code: string, signal: AbortSignal) => {
        signals.push(signal); const d = deferred(); barcodes.push(d); return d.promise;
      },
      identifyPhoto: (_uri: string, _country: string, signal: AbortSignal) => {
        signals.push(signal); const d = deferred(); identified.push(d); return d.promise;
      },
      searchListings: (_input: unknown, signal: AbortSignal) => {
        signals.push(signal); const d = deferred(); searched.push(d); return d.promise;
      },
    },
    "expo-image-manipulator": { SaveFormat: { JPEG: "jpeg" }, manipulateAsync: async () => ({ base64: "thumbnail", uri: "file:///thumbnail" }) },
    "expo-crypto": { randomUUID: () => `scan-${identified.length}` },
    "./photo-scan-history": { photoScanHistory: { save: async (item: unknown) => saved.push(item) } },
    "@/shared/photo-search-query": { photoSearchQueries },
    "@/shared/barcode": { normalizeBarcode },
    "./temporary-photo": { discardTemporaryPhoto: () => {} },
    "./photo-consent": { ensurePhotoConsent: async () => true },
    "@/shared/scan-deadline": {
      SCAN_TIMEOUT_MESSAGE: "Scan failed. Check your connection and try again.",
      scheduleScanDeadline: (handlers: { onSlow: () => void; onFail: () => void }) => {
        const entry = { ...handlers, stopped: false };
        deadlines.push(entry);
        return () => { entry.stopped = true; };
      },
    },
  });
  const view = () => { index = 0; return module.ScanSessionProvider({ children: null }).value; };
  return { view, identified, barcodes, searched, saved, signals, deadlines };
}

test("barcode scans start once, search identified product, and save to history", async () => {
  const h = sessionHarness();
  assert.equal(h.view().startBarcode("036000291452"), true);
  assert.equal(h.view().startBarcode("036000291452"), false);
  assert.equal(h.view().session.stage, "identifying");
  await flush();
  h.barcodes[0].resolve({ query: "Test Paper", imageUrl: "https://example.com/p.jpg" });
  await flush();
  assert.equal(h.searched.length, 1);
  h.searched[0].resolve({ query: "Test Paper", offers: [] });
  await flush();
  assert.equal(h.view().session.stage, "ready");
  assert.equal(h.saved[0].source, "barcode");
  assert.equal(h.saved[0].barcode, "036000291452");
  assert.equal(h.saved[0].photoUri, null);
});
test("canceling barcode identification ignores late success and starts no shopping request", async () => {
  const h = sessionHarness();
  h.view().startBarcode("036000291452");
  await flush();
  h.view().cancel();
  h.barcodes[0].resolve({ query: "Test Paper", imageUrl: null });
  await flush();
  assert.equal(h.signals[0].aborted, true);
  assert.equal(h.saved.length, 0);
  assert.equal(h.searched.length, 0);
  assert.equal(h.view().busy, false);
});
test("failed barcode lookup can retry and saved barcode scans restore without a lookup", async () => {
  const h = sessionHarness();
  h.view().startBarcode("036000291452");
  await flush();
  h.barcodes[0].reject(new Error("Barcode not found"));
  await flush();
  assert.equal(h.view().session.stage, "error");
  const pending = h.view().retry();
  await flush();
  assert.equal(h.barcodes.length, 2);
  h.barcodes[1].resolve({ query: "Test Paper", imageUrl: null });
  await flush();
  h.searched[0].resolve({ query: "Test Paper", offers: [] });
  await pending;
  assert.equal(h.view().restore(h.saved.at(-1)), true);
  assert.equal(h.view().session.source, "barcode");
  assert.equal(h.view().session.barcode, "036000291452");
  assert.equal(h.barcodes.length, 2);
});

test("cancel identification, immediately recapture, and ignore old success/finally", async () => {
  const h = sessionHarness();
  await h.view().capture(); await flush();
  assert.equal(h.view().session.stage, "identifying");
  h.view().cancel();
  assert.equal(h.signals[0].aborted, true);
  assert.equal(h.view().busy, false);
  await h.view().capture(); await flush();
  h.identified[0].resolve({ matches: [{ title: "Old product" }] });
  await flush();
  assert.equal(h.searched.length, 0, "late identification must not start shopping");
  assert.equal(h.saved.length, 0);
  assert.equal(h.view().busy, true, "old finally cannot unlock new scan");
  assert.equal(await h.view().capture(), false);
  h.identified[1].resolve({ matches: [{ title: "New product" }], result: { query: "New product", offers: [] } });
  await flush();
  assert.equal(h.searched.length, 0, "photo scan must not make an automatic Shopping request");
  assert.equal(h.view().session.query, "New product");
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].query, "New product");
});

test("cancel listing search and ignore late rejection while new scan runs", async () => {
  const h = sessionHarness();
  await h.view().capture(); await flush();
  h.identified[0].resolve({ matches: [{ title: "First product" }], result: { query: "First product", offers: [] } });
  await flush();
  const initialHistory = h.saved.length;
  void h.view().refine("Another product");
  assert.equal(h.view().session.stage, "searching");
  h.view().cancel();
  assert.equal(h.signals[1].aborted, true);
  await h.view().capture(); await flush();
  h.searched[0].reject(new Error("old timeout"));
  await flush();
  assert.equal(h.view().session.stage, "identifying");
  assert.equal(h.view().session.error, null);
  assert.equal(h.saved.length, initialHistory);
});

test("cancel refinement preserves previous results and saved history", async () => {
  const h = sessionHarness();
  const result = { query: "Saved product", offers: [{ title: "Existing offer" }] };
  h.view().restore({ id: "history", timestamp: 1, photoUri: null, query: result.query, matches: [], result, error: null, condition: "used" });
  const first = h.view().refine("Different product", "new");
  h.view().cancel();
  assert.equal(h.view().session.result, result);
  const second = h.view().refine("Latest product");
  h.searched[0].resolve({ query: "Different product", offers: [] });
  await first;
  assert.equal(h.view().session.stage, "searching");
  assert.equal(h.saved.length, 0);
  h.searched[1].resolve({ query: "Latest product", offers: [] });
  await second;
  assert.equal(h.view().session.query, "Latest product");
  assert.equal(h.saved.length, 1);
});

test("cancel during native photo preparation does not upload afterward", async () => {
  const prepare = deferred<string>();
  const module = load("lib/shopping-client.ts", {
    "./device-client": { registerDevice: async () => ({}) },
    "./device-id": { getDeviceCredentials: async () => ({ deviceId: "test", key: "test" }) },
    "./query-client": { getApiUrl: () => "https://example.com" },
    "./native-camera": { prepareProductPhoto: () => prepare.promise },
    "./photo-consent": { ensurePhotoConsent: async () => true },
    "@/shared/cancellation": { throwIfCanceled },
  });
  const controller = new AbortController();
  const pending = module.identifyPhoto("file:///photo.jpg", "US", controller.signal);
  controller.abort();
  prepare.resolve("base64");
  await assert.rejects(pending, { name: "AbortError" });
});

test("client abort reaches fetch and remains cancellation rather than timeout", async () => {
  const originalFetch = global.fetch;
  const started = deferred<AbortSignal>();
  global.fetch = async (_url, init) => {
    started.resolve(init!.signal!);
    return new Promise((_resolve, reject) => init!.signal!.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))));
  };
  try {
    const module = load("lib/shopping-client.ts", {
      "./device-client": { registerDevice: async () => ({}) },
      "./device-id": { getDeviceCredentials: async () => ({ deviceId: "test", key: "test" }) },
      "./query-client": { getApiUrl: () => "https://example.com" },
      "./native-camera": {},
      "./photo-consent": { ensurePhotoConsent: async () => true },
      "@/shared/cancellation": { throwIfCanceled },
    });
    const controller = new AbortController();
    const pending = module.searchListings({ query: "Product", country: "US" }, controller.signal);
    const signal = await started.promise;
    controller.abort();
    assert.equal(signal.aborted, true);
    await assert.rejects(pending, { name: "AbortError" });
  } finally { global.fetch = originalFetch; }
});

test("temporary photo cleanup only deletes cache files", () => {
  const deleted: string[] = [];
  const module = load("lib/temporary-photo.ts", {
    "expo-file-system": {
      Paths: { cache: { uri: "file:///app/cache/" } },
      File: class {
        exists = true;
        constructor(private uri: string) {}
        delete() { deleted.push(this.uri); }
      },
    },
  });
  for (const uri of ["data:image/jpeg;base64,saved", "file:///library/photo.jpg", "file:///app/cache/temporary.jpg"]) {
    module.discardTemporaryPhoto(uri);
  }
  assert.deepEqual(deleted, ["file:///app/cache/temporary.jpg"]);
});

test("slow scans show a weak-connection notice, then fail at the deadline and ignore late results", async () => {
  const h = sessionHarness();
  assert.equal(h.view().startBarcode("012345678905"), true);
  await flush();
  const deadline = h.deadlines.at(-1)!;
  deadline.onSlow();
  assert.equal(h.view().session.slowConnection, true);
  assert.equal(h.view().session.stage, "identifying");
  deadline.onFail();
  const timedOut = h.view().session;
  assert.equal(timedOut.stage, "error");
  assert.equal(timedOut.errorCode, "SCAN_TIMEOUT");
  assert.equal(timedOut.slowConnection, false);
  assert.equal(h.signals.at(-1)!.aborted, true);
  assert.equal(h.view().busy, false);
  h.barcodes.at(-1)!.resolve({ query: "Late product", imageUrl: null, scanPermit: "p" });
  await flush(); await flush();
  assert.equal(h.view().session.stage, "error");
  assert.equal(h.searched.length, 0);
  assert.equal(h.saved.length, 0);
});

test("a completed scan stops its deadline", async () => {
  const h = sessionHarness();
  h.view().startBarcode("012345678905");
  await flush();
  h.barcodes.at(-1)!.resolve({ query: "Water bottle", imageUrl: null, scanPermit: "p" });
  await flush(); await flush();
  h.searched.at(-1)!.resolve({ query: "Water bottle", offers: [] });
  for (let i = 0; i < 6; i++) await flush();
  assert.equal(h.view().session.stage, "ready");
  assert.equal(h.deadlines.at(-1)!.stopped, true);
});
