export type PlanKind = "monthly" | "annual";
export type PlanOption = {
  kind: PlanKind;
  productId: string;
  price: string;
  period: "month" | "year";
  /** Localized monthly equivalent from the store, for yearly plans. */
  pricePerMonth: string | null;
  /** Whole-percent saving of yearly versus 12 monthly payments; null when not a real saving. */
  savingsPercent: number | null;
};
/** `complete` is false when only Monthly loaded (e.g. Apple's yearly price timed out on a weak connection). */
export type ProPaywallPlan = { mode: "native" | "test"; options: PlanOption[]; complete: boolean };

// Store product IDs change when prices change (200 → 222/333), so plans are
// chosen by package type from the current offering, never by hardcoded IDs.
// Test Store products are kept separate from real App Store products.
const TEST_IDS: Record<PlanKind, string> = { monthly: "monthly", annual: "yearly" };

function validPackage(pkg: any, type: "MONTHLY" | "ANNUAL", kind: PlanKind, test: boolean) {
  const id = pkg?.product?.identifier;
  return !!pkg && pkg.packageType === type && typeof id === "string" && !!id &&
    (test ? id === TEST_IDS[kind] : !Object.values(TEST_IDS).includes(id)) &&
    typeof pkg.product.priceString === "string" && !!pkg.product.priceString.trim();
}

export function selectProPackages(offerings: any, test: boolean) {
  const current = offerings?.current;
  const monthly = current?.monthly;
  if (!validPackage(monthly, "MONTHLY", "monthly", test)) {
    throw new Error("Seller Scan Pro’s plans are unavailable. Please retry.");
  }
  const annual = validPackage(current?.annual, "ANNUAL", "annual", test) ? current.annual : null;
  return { monthly, annual };
}

export function annualSavingsPercent(monthly: { price?: unknown; currencyCode?: unknown }, annual: { price?: unknown; currencyCode?: unknown }) {
  if (typeof monthly.price !== "number" || typeof annual.price !== "number" ||
    monthly.price <= 0 || annual.price <= 0 || monthly.currencyCode !== annual.currencyCode) return null;
  // Round down so the advertised saving is never overstated.
  const percent = Math.floor((1 - annual.price / (monthly.price * 12)) * 100);
  return percent >= 1 ? percent : null;
}

export function buildPaywallPlan(offerings: any, test: boolean): ProPaywallPlan {
  const { monthly, annual } = selectProPackages(offerings, test);
  const options: PlanOption[] = [];
  if (annual) options.push({
    kind: "annual", productId: annual.product.identifier, price: annual.product.priceString, period: "year",
    pricePerMonth: typeof annual.product.pricePerMonthString === "string" ? annual.product.pricePerMonthString : null,
    savingsPercent: annualSavingsPercent(monthly.product, annual.product),
  });
  options.push({ kind: "monthly", productId: monthly.product.identifier, price: monthly.product.priceString,
    period: "month", pricePerMonth: null, savingsPercent: null });
  return { mode: test ? "test" : "native", options, complete: !!annual };
}

/** Returns the package for the exact product the shopper chose, or null if pricing changed. */
export function packageForProduct(offerings: any, test: boolean, productId: string) {
  const { monthly, annual } = selectProPackages(offerings, test);
  return [monthly, annual].find(pkg => pkg?.product.identifier === productId) ?? null;
}
