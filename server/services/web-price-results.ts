import type { ListingSearchInput } from "../../shared/shopping";
import { normalizeOffers, safeUrl } from "./searchapi";

type Row = Record<string, unknown>;
const text = (value: unknown) => typeof value === "string" ? value : "";
const object = (value: unknown): Row => value && typeof value === "object" ? value as Row : {};
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(object) : [];

// Only explicit currency amounts. Never interpret ratings, UPCs or model numbers as prices.
export function webPrice(value: string): { price: string; amount: number } | null {
  // Prefer an explicitly labelled current price over unrelated phone numbers or shipping prose.
  // Old/MSRP prices, minimums and financing must never take this shortcut.
  const labelled = value.match(/\b(?:current|regular|sale)\s+price(?:\s+is)?\s*:?\s*((?:USD\s*\$?|US\$|CAD\s*\$?|CA\$|AUD\s*\$?|A\$|GBP\s*|EUR\s*|[$£€])\s*[\d,]+(?:\.\d{1,2})?)(?![\d,]|\.\d)/i);
  if (labelled && !/\b(from|starting|monthly|per month|installments?)\b|\/mo\b/i.test(value)) {
    return webPrice(labelled[1]);
  }
  if (/\b(from|starting|save|shipping|delivery|was|msrp|monthly|payments?|installments?|coupon)\b|\/mo\b|\d\s*[-–]\s*[$£€\d]/i.test(value)) return null;
  const matches = [...value.matchAll(/(?:USD\s*\$?|US\$|CAD\s*\$?|CA\$|AUD\s*\$?|A\$|GBP\s*|EUR\s*|[$£€])\s*(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?![\d,]|\.\d)/g)];
  const prices = matches.map(match => ({ price: match[0].trim(), amount: Number(match[1].replace(/,/g, "")) }));
  if (!prices.length || prices.some(p => !Number.isFinite(p.amount) || p.amount <= 0)) return null;
  // Multiple different amounts can be discounts, ranges or different variants; do not guess.
  if (new Set(prices.map(p => `${p.price.replace(/[\d.,\s]/g, "")}:${p.amount}`)).size !== 1) return null;
  return prices[0];
}

/** Organic Google pages only: not Shopping ads, AI summaries or inferred product prices. */
export function normalizeWebPrices(data: Record<string, unknown>, input: ListingSearchInput, currency: string) {
  let excluded = 0;
  const seen = new Set<string>();
  const candidates = rows(data.organic_results).flatMap(row => {
    const title = text(row.title);
    const url = safeUrl(row.link);
    if (!title || !url || /\/(reviews?|blog|news|forum)(\/|[?#])|\breview\b/i.test(`${url} ${title}`)) {
      excluded++; return [];
    }
    const parsed = new URL(url);
    // Preserve Google's opaque organic redirects as comparison links, never invent store URLs.
    if (/(^|\.)google\.[a-z.]+$/i.test(parsed.hostname) && parsed.pathname !== "/goto") {
      excluded++; return [];
    }
    if (seen.has(url)) return [];
    const rich = object(row.rich_snippet);
    const extensions = [row.extensions, object(rich.top).extensions, object(rich.bottom).extensions]
      .flatMap(value => Array.isArray(value) ? value.filter(v => typeof v === "string") as string[] : []);
    const structured = [text(row.price), ...extensions].map(webPrice).filter(p => p !== null);
    const price = structured.length
      ? (new Set(structured.map(p => `${p.price}:${p.amount}`)).size === 1 ? structured[0] : null)
      : webPrice(text(row.snippet));
    if (!price) { excluded++; return []; }
    seen.add(url);
    return [{ title, link: url, seller: text(row.source) || parsed.hostname,
      price: price.price, extracted_price: price.amount,
      thumbnail: row.thumbnail || (Array.isArray(row.images) ? row.images[0] : undefined) }];
  });
  // The same Google page also carries priced store listings. These come with a store
  // name and an explicit price, and open Google's offer page for that listing (labelled
  // "View Offers on Google"). Direct organic store pages stay first in provider order.
  const shopping = rows(data.inline_shopping).filter(row => {
    if (text(row.title) && safeUrl(row.link) && text(row.price)) return true;
    excluded++; return false;
  });
  const result = normalizeOffers({ shopping_results: [...candidates, ...shopping] }, {
    product: input.query, country: input.country, condition: input.condition ?? "any",
    size: "N/A", color: "N/A", quantity: 1,
  }, currency);
  return { ...result, excluded: result.excluded + excluded };
}
