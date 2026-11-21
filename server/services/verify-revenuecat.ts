import { ReplitConnectors } from "@replit/connectors-sdk";
import { subscriptionAccess, type VerifiedAccess } from "../../shared/purchase-verification";

const connectors = new ReplitConnectors();
// Bound successful verification to five minutes and subscription expiry.
const cached = new Map<string, { until: number; value: VerifiedAccess }>();
const pending = new Map<string, Promise<VerifiedAccess>>();
export function forgetBillingCustomer(customerId: string) {
  for (const key of cached.keys()) if (key.endsWith(`:${customerId}`)) cached.delete(key);
  // Late requests can no longer repopulate cached customer data.
  for (const key of pending.keys()) if (key.endsWith(`:${customerId}`)) pending.delete(key);
}
export async function verifyRevenueCat(customerId: string, test: boolean | "apple-sandbox" = false, refresh = false): Promise<VerifiedAccess> {
  if (test === true && process.env.NODE_ENV !== "development") throw new Error("Test verification unavailable");
  const project = process.env.REVENUECAT_PROJECT_ID;
  const entitlement = process.env.REVENUECAT_PRO_ENTITLEMENT_ID;
  if (!project || !entitlement) throw new Error("Billing verification not configured");
  const environment = test ? "sandbox" : "production";
  const store = test === true ? "test_store" : "app_store";
  const cacheKey = `${environment}:${store}:${customerId}`;
  const hit = cached.get(cacheKey);
  if (!refresh && hit && hit.until > Date.now()) return hit.value;
  const running = pending.get(cacheKey);
  if (running) {
    if (!refresh) return running;
    // A post-purchase refresh must not reuse an older pre-purchase lookup.
    await running.catch(() => {});
    // Another forced refresh may already have started after the same wait.
    // Share that newer request rather than racing it with a second response.
    const newer = pending.get(cacheKey);
    if (newer && newer !== running) return newer;
  }
  const request = loadAccess(customerId, project, entitlement, environment, store);
  pending.set(cacheKey, request);
  try {
    const value = await request;
    if (cached.size >= 1000) cached.delete(cached.keys().next().value!);
    if (pending.get(cacheKey) === request) cached.set(cacheKey, { until: Math.min(Date.now() + 300000,
      value.expirationDate ? Date.parse(value.expirationDate) : Infinity), value });
    return value;
  } catch (error) {
    if (pending.get(cacheKey) === request) cached.delete(cacheKey);
    throw error;
  } finally {
    if (pending.get(cacheKey) === request) pending.delete(cacheKey);
  }
}

async function loadAccess(customerId: string, project: string, entitlement: string,
  environment: "sandbox" | "production", store: "app_store" | "test_store"): Promise<VerifiedAccess> {
  const root = `/v2/projects/${encodeURIComponent(project)}/customers/${encodeURIComponent(customerId)}/subscriptions`;
  let path: string | null = `${root}?environment=${environment}&limit=100`;
  const subscriptions: unknown[] = [];
  const signal = AbortSignal.timeout(12000);
  for (let pages = 0; path && pages < 10; pages++) {
    const res = await connectors.proxy("revenuecat", path, { method: "GET", signal });
    if (res.status === 404 && pages === 0) return { hasAccess: false, expirationDate: null };
    if (!res.ok) throw new Error("RevenueCat verification unavailable");
    const data = await res.json();
    if (!Array.isArray(data.items)) throw new Error("Invalid billing response");
    subscriptions.push(...data.items);
    path = data.next_page || null;
    if (path && !path.startsWith(root + "?")) throw new Error("Unexpected billing continuation");
  }
  if (path) throw new Error("Billing response exceeded verification limit");
  return subscriptionAccess(subscriptions, entitlement, environment, Date.now(), store);
}
