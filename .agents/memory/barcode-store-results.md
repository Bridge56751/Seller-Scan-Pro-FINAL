---
name: Barcode store results
description: Which Google result types give realistic barcode store listings, and why.
---
Barcode scans use one regular Google search and keep both priced organic results and that page's inline shopping listings.

**Why:** Measured on 2026-11-28 with real barcodes. Organic-only results found 0-3 priced stores per scan, because most snippets have no clear price. The separate google_shopping engine, queried with Barcode Lookup's long product titles, returned irrelevant shops (an energy drink matched supplement and bicycle stores). That is why the user's earlier TestFlight barcode results were poor. Inline shopping on the regular Google page returned 7-30 relevant grocery and retail listings.

**How to apply:** Do not switch barcode scans back to the google_shopping engine. Inline thumbnails are small base64 data images; they are allowed in responses but stripped before saving History so local storage stays small.
