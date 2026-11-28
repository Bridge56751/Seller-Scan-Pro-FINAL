import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWebPrices, webPrice } from "../server/services/web-price-results";
import { findListings } from "../server/services/listing-search";

const input = { query: "Sony WH-1000XM5 black", country: "US", source: "barcode" as const };
test("extract explicit prices without mistaking numbers, ranges or shipping for product prices", () => {
  assert.equal(webPrice("Buy for $249.99. In stock.")?.amount, 249.99);
  assert.equal(webPrice("£1,249.50")?.amount, 1249.5);
  assert.equal(webPrice("Regular price $29.99. Call (513) 267-1528. Store hours 11-6.")?.amount,29.99);
  assert.equal(webPrice("Current price is USD$398.00$39800. Add to cart.")?.amount,398);
  for (const value of ["4.9 stars, 2026 model", "Shipping $5.00", "from $19.99", "$20 - $30",
    "Was $50 now $40", "$10 monthly", "Save $10", "$40 and $50", "$0.00", "$12.345"]) {
    assert.equal(webPrice(value), null, value);
  }
});
test("only priced organic results survive; stores are unrestricted and duplicate URLs removed", () => {
  const row = { title: input.query, link: "https://www.temu.com/item", snippet: "Price $249.99", source: "Temu" };
  const result = normalizeWebPrices({organic_results: [row, row,
    {...row, link:"https://example.com/review", title:"Sony review"},
    {...row, link:"http://example.com/item"},
    {...row, link:"https://example.com/item", snippet:"No price"},
  ], shopping_results:[row]}, input, "USD");
  assert.equal(result.offers.length, 1);
  assert.equal(result.offers[0].amount, 249.99);
  assert.equal(result.offers[0].currency, "USD");
  assert.equal(result.excluded, 3);
});
test("rich price extensions take precedence over shipping snippet; Google redirect stays honest", () => {
  const result = normalizeWebPrices({organic_results:[{
    title:input.query, link:"https://www.google.com/goto?url=opaque", source:"Store",
    rich_snippet:{bottom:{extensions:["$249.99", "In stock", "4.8 stars"]}},
    snippet:"Shipping $5.00",
  }]},input,"USD");
  assert.equal(result.offers[0].amount,249.99);
  assert.equal(result.offers[0].linkKind,"comparison");
});
test("barcode searches use only Google web search, including empty results", async () => {
  let calls = 0;
  const result = await findListings({...input, automatic:true}, "USD", async params => {
    calls++;
    assert.equal(params.engine, "google");
    assert.match(params.q, /Sony WH-1000XM5 black buy price/);
    assert.equal(params.link, undefined);
    return {organic_results:[],shopping_results:[{title:"Ignored",price:"$10",link:"https://example.com"}]};
  });
  assert.equal(calls,1);
  assert.deepEqual(result.offers,[]);
});
test("priced store listings on the same Google page are kept after direct store pages", () => {
  const result = normalizeWebPrices({
    organic_results: [{ title: input.query, link: "https://store.example/item", snippet: "Price $260.00", source: "Store" }],
    inline_shopping: [
      { title: input.query, link: "https://www.google.com/search?ibp=oshop&prds=1", seller: "Walmart", price: "$248.00", extracted_price: 248 },
      { title: input.query, link: "https://www.google.com/search?ibp=oshop&prds=2", seller: "No price" },
      { title: "", link: "https://www.google.com/search?ibp=oshop&prds=3", seller: "No title", price: "$1.00", extracted_price: 1 },
    ],
  }, input, "USD");
  assert.deepEqual(result.offers.map(o => [o.seller, o.amount, o.linkKind]),
    [["Walmart", 248, "comparison"], ["Store", 260, "store"]]);
  assert.equal(result.excluded, 2);
});
