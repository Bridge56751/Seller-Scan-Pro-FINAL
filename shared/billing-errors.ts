function errorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const value = error as { code?: unknown; errorCode?: unknown };
  const code = value.code ?? value.errorCode;
  return typeof code === "string" || typeof code === "number" ? String(code) : null;
}

// React Native reports string `code`; the Web/Test Store SDK can report numeric `errorCode`.
export function isPurchaseCancelled(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  return (error as { userCancelled?: boolean }).userCancelled === true || errorCode(error) === "1";
}

/**
 * Apple can finish a charge before its receipt includes the product, which is
 * especially common in the sandbox App Review uses. RevenueCat reports this as
 * an invalid ("8") or missing ("9") receipt. Recover by syncing, never by buying again.
 */
export function isReceiptSyncError(error: unknown): boolean {
  const code = errorCode(error);
  return code === "8" || code === "9";
}
