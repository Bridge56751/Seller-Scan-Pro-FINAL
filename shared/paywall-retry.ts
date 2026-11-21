// Retry store metadata only, never transactions. Back off without giving up.
export function paywallRetryDelay(failures: number) {
  return Math.min(30000, 2000 * 2 ** Math.min(4, Math.max(0, failures - 1)));
}

export async function loadPaywallWithTimeout<T>(load: () => Promise<T>, timeoutMs = 20000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(load),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("The store is taking longer than expected.")), timeoutMs);
      }),
    ]);
  } finally { clearTimeout(timer); }
}
