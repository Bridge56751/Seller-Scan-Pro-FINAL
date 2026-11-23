import test from "node:test";
import assert from "node:assert/strict";
import { isApprovedMarketplaceUrl, isAllowedScanListing } from "../shared/marketplace-policy";
import { normalizeLensOffers } from "../server/services/searchapi";

test("resale marketplaces, established retailers and selected brand stores are included",()=>{
  for (const url of ["https://www.ebay.com/itm/1","https://www.mercari.com/us/item/1",
    "https://www.ebay.co.uk/itm/1","https://poshmark.com/listing/1","https://www.nike.com/t/1",
    "https://www.bestbuy.com/site/1","https://www.amazon.com/dp/1"]) {
    assert.equal(isApprovedMarketplaceUrl(url),true,url);
  }
});
test("additional established stores appear in photo results", () => {
  for (const host of ["kohls.com", "cvs.com", "walgreens.com", "newegg.com"]) {
    assert.equal(isAllowedScanListing(`https://www.${host}/product`, "photo"), true);
    assert.equal(isAllowedScanListing(`https://${host}.evil.example/product`, "photo"), false);
  }
});
test("barcode listings allow any store while photos retain the allowlist", () => {
  for (const url of ["https://temu.com/item", "https://independent.example/item", "https://google.com/shopping/product/1"]) {
    assert.equal(isAllowedScanListing(url, "barcode"), true);
    assert.equal(isAllowedScanListing(url, "photo"), false);
  }
  for (const source of ["barcode", "photo"] as const) {
    for (const url of ["javascript:alert(1)", "http://ebay.com/item", "https://user:pass@ebay.com/item", "https://ebay.com:8443/item", ""]) {
      assert.equal(isAllowedScanListing(url, source), false);
    }
  }
});
test("Temu, unknown stores, spoofed names and disguised URLs are excluded",()=>{
  for (const url of ["https://www.temu.com/item","https://temu.com","https://ebay.com.evil.example/1",
    "https://fake-ebay.com/1","https://ebay.com@evil.example/1","http://www.ebay.com/itm/1",
    "https://unknown.example/1","https://www.ebay.com:8443/itm/1","javascript:alert(1)",""]) {
    assert.equal(isApprovedMarketplaceUrl(url),false,url);
  }
});
test("seller labels cannot bypass destination filtering; unpriced approved matches survive",()=>{
  const result=normalizeLensOffers({visual_matches:[
    {title:"Bottle",source:"eBay",link:"https://temu.com/1",price:"$1",extracted_price:1},
    {title:"Bottle",source:"Official authorized retailer",link:"https://unknown.example/1"},
    {title:"Bottle",source:"Mercari",link:"https://www.mercari.com/us/item/1"},
  ]});
  assert.equal(result.excluded,2);
  assert.equal(result.offers.length,1);
  assert.equal(result.offers[0].seller,"Mercari");
  assert.equal(result.offers[0].amount,null);
});
