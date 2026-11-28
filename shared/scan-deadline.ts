// A scan on a weak connection should tell the shopper it is still working,
// then give up cleanly instead of spinning indefinitely.
export const SCAN_SLOW_NOTICE_MS = 10_000;
export const SCAN_FAIL_MS = 20_000;
export const SCAN_TIMEOUT_MESSAGE = "Scan failed. Check your connection and try again.";

export function scheduleScanDeadline(handlers: { onSlow: () => void; onFail: () => void }) {
  const slow = setTimeout(handlers.onSlow, SCAN_SLOW_NOTICE_MS);
  const fail = setTimeout(handlers.onFail, SCAN_FAIL_MS);
  return () => { clearTimeout(slow); clearTimeout(fail); };
}
