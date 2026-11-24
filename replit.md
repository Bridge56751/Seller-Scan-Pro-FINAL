# Seller Scan - Replit Agent Guide

Barcode listing searches use SearchAPI's regular Google engine, not Google Shopping or Lens. Keep only organic results with explicit, unambiguous currency prices; do not invent prices from model numbers or scrape arbitrary pages. No store allowlist applies to barcode results. Photo Lens results are unchanged. **Why:** The user chose regular Google search because Shopping was not finding useful barcode listings. Search-index prices are not verified live checkout prices.

## Current scope override

Marketplace selection: favor resale marketplaces (including eBay and Mercari), established retailers, and selected known official brand domains. Exclude Temu and unfamiliar destinations using actual URL hosts, not provider seller labels. Being listed does not verify an individual seller's authorization or authenticity. **Why:** The user wants comparable sources “like what a reseller would want to see.”

The released app is iOS-only. **Why:** The user stated, “this is only going to be an ios app.” Preserve web/Expo previews for development, but target iOS for production device-abuse protections.

The RevenueCat project for this app is **Seller Scan**, not **Lens Lingo**. Do not modify Lens Lingo when configuring or testing this app's billing. **Why:** The user explicitly identified Lens Lingo as another project.

RevenueCat testing uses a separate `REVENUECAT_TEST_STORE_API_KEY` in development Expo Go/web, with a separate persistent test-customer identity. Keep the existing Apple SDK key unchanged. The user approved development scanning for explicitly allowlisted test customers with server-verified active Test Store subscriptions. This is separate from paid status: it must never grant production access or bypass the 1,000/month and 10/minute limits. Keep tester identifiers in development-only configuration, not source code. Test-created search permits must also be unusable in production even if the database is shared. The test-key endpoint must reject production requests. The Seller Scan Pro paywall uses real monthly offering pricing and native purchase/restore on iOS; Expo Go/web previews use visibly labeled Test Store actions. Do not change external billing products or pricing without authorization. **Why:** The user requested a real paywall and then approved controlled Test Store scanning to test the app on their phone without a real purchase.

The user wants automatic device-ID authentication backed by Supabase, without collecting personal information or requiring email/password sign-in. Do not add account registration or login screens. Preserve the existing app name and UI; do not rename it Odo. Device/customer registrations use Supabase; the original database and local History remain intact. The free offer is now one lifetime photo scan and one lifetime barcode scan per registered customer, enforced on the server, replacing the prior five-scan proposal. Existing customers receive these new type-specific allowances at rollout because historical counters did not distinguish scan types. Fresh device registration is still not physical-device attestation and can create fresh allowances. **Why:** The user explicitly corrected the sign-in approach and app name, then requested one free scan of each type and actual enforcement.

Billing identity must be assigned by the server and bound to the saved device credential, not accepted from request bodies. Native RevenueCat customers use the assigned live ID; Test Store uses a separate server-assigned test ID. Native anonymous customers are linked using the RevenueCat SDK so existing purchases can be associated without a user-facing sign-in. The server verifies the exact Seller Scan Pro entitlement and production Apple subscription through the RevenueCat connector. Never grant paid access from the client SDK response, a local flag, or Test Store purchases. An unavailable verification is an error, not proof of payment. **Why:** The user asked for customer IDs and authenticated RevenueCat purchases without account registration.

Barcode scanning is a separate bottom navigation tab alongside the unchanged photo Scan action. Use on-device Expo Camera detection, then Barcode Lookup for identity and the existing shopping service for offers. Do not use provider store prices as current offers; evaluation returned years-old prices. Barcode results have no store allowlist, but retain link-safety checks; photo results retain the approved-store allowlist. Unknown codes and quota failures should be explicit, never fabricated or silently replaced with another product. Barcode scans belong in the existing local History and retain cancellation support. **Why:** The user approved replacing UPCitemdb with Barcode Lookup and removing store filtering from barcode scans; keep the existing camera and UI and avoid stale prices.

The new product direction is a shopper-focused price comparison app: identify goods using native-camera photos (not barcodes), then compare real shopping prices. This supersedes the earlier seller-profit direction. Preserve the existing UI's visual style and mobile layout; the user explicitly said “BUT LEAVE THE UI.” The user has now approved SearchApi.io (not SerpApi). Do not invent prices or reconnect removed providers.

**Why:** The user changed course to AI/API-assisted photo scanning for shoppers finding the cheapest marketplace, and explicitly wants to keep the UI they like.

Keep the shopper experience narrowly focused: someone sees an item (for example, a water bottle), photographs it, learns what it is, and finds the cheapest listed marketplace offer with a link to buy. No shipping calculations, seller-profit tools, or extra shopping-management features. Preserve the UI; do not expand the flow into a detailed shopping questionnaire.

Shopping results should follow the user's supplied reference: compact rows with a product picture, price, marketplace/store, and View Listing action. Keep the existing app style and rank comparable matching offers by listed price; never fabricate missing product images or prices.

Results must stay focused on price and a buying link, with the photo/name/store identifying the listing. Do not show sales rank, BSR, sales estimates or reseller metrics, and avoid “ranked/unranked” jargon. **Why:** The user explicitly said sales rank does not matter and asked for “just ... price a link.”

For scan reliability, the user approved cleaning visual-match titles and at most one shorter-query fallback after an empty automatic shopping search. Never retry provider errors automatically or alter manually refined queries. Share one 60-second shopping budget across attempts; avoid extra ad-link resolution while loading results. Record only stage timings/counts/error codes, never product queries, images, provider responses, or photo URLs. **Why:** Scans were slow and sometimes empty; an additional lookup was explicitly approved only for an empty-result fallback.

“Price: Low to High” must sort every displayed price in the selected currency together, regardless of match confidence or promotional restrictions. Never split matching and related listings into separate price groups. Keep different currencies and unavailable amounts after that list; lowest-comparable-price eligibility is separate from display order. **Why:** The user corrected the previous grouped sorting because low-to-high did not actually display prices in order.

The user approved a Pocket Pricer-inspired, results-first scan flow: native capture → automatic identification and shopping search → dedicated Scan Results screen. Show the photo, likely product name and listings immediately. Refine Search / Wrong Item is optional after results, not a mandatory questionnaire. Keep Scan Again easy to reach. Auto-selected visual suggestions and their listings are possible matches, never falsely user-confirmed exact variants; no seller-profit or resale-estimate features.

The Scan tab is only a camera action, never a landing screen. Do not reintroduce the “See it. Scan it.” page or a second camera-launch button. Canceling capture leaves the shopper on their previous tab; accepting a photo opens results and saves history. The initial app destination is Search.

**Why:** The user explicitly corrected this: “the scan button should only be a camera get rid of that other screen.”

**Why:** The user explicitly corrected the scope: “just scan find and find the cheapest marketplace,” not shipping or everything else.

Geographic goal: support all countries, primarily the US. Build country-aware comparisons with US defaults; clearly disclose unavailable regional coverage rather than presenting US listings as local offers. This is a product goal, not a claim that any selected provider covers every country.

Provider setup is now approved using a dedicated SearchApi key stored server-side as SEARCHAPI_API_KEY. Leave the user's other app, its existing key, and account-wide settings untouched. The user is not concerned about shared usage limits; their concern is breaking the other integration.

**Why:** The user subsequently chose “Proceed with SearchApi” and supplied the key securely. The user explicitly removed the custom photo-sharing consent step. Keep only the OS camera permission before opening the camera; Scan-tab taps then open the native camera directly and accepted photos process automatically. Clearly disclose SearchApi/Google Lens processing without a blocking popup. Canceling the camera must never upload a photo. Preserve the existing visual style.

Permission presentation: no custom Allow / Don’t Allow popup. Keep full processing/privacy details in Photo & Shopping Privacy and a brief provider disclosure on the scan screen. Do not claim this implementation establishes legal compliance or App Store approval.

The user requested removal of Keepa, Amazon-hosted product images, and unpkg. Do not reconnect these providers or substitute mock data. Legacy product details/charts remain paused; saved legacy history and subscription management remain available. The newer shopper-focused Seller Scan Pro paywall supersedes the old pause on presenting new subscriptions. Legacy product endpoints still return HTTP 503 without external calls. Provider descriptions below are historical and do not describe currently enabled functionality.

**Why:** The user explicitly chose to disable product-data features for now when removing these services. Removing code does not cancel provider billing or existing Apple subscriptions.

## Current shopping implementation

- All provider-backed shopping routes require device credentials and enforce 1,000 started scans per customer per UTC calendar month and 10 per rolling minute using atomic Supabase reservations. Limits apply to free and paid customers. New attempts use cached server-verified RevenueCat production access; free customers receive exactly one photo attempt and one barcode attempt, enforced under the same database lock. Each identification includes one single-use price-search permit, so completion is not billed twice. Additional searches/refinements require paid access. Free usage never resets monthly or on subscription expiry. Started attempts are not refunded on failure/cancellation because upstream calls may be billable; denied requests and billing-verification failures consume nothing. Opening the camera without submitting or reopening History does not count. **Why:** The user requested scan caps plus enforced one-time free allowances, without a RevenueCat round trip for every scan.

The user clarified that scanning should not ask for country: scan a product, show comparable listings, and help find the cheapest place to buy the same item. Use US listings by default in the scan flow and label the market, without a country-selection step. Keep the product-match check lightweight; detailed corrections are optional.

- Photo scans now show SearchApi Google Lens `visual_matches` directly, without an automatic Shopping query. Prioritize matches with listed prices, preserve visual provider order within those groups, and label missing prices “No price listed.” Google Shopping remains an explicitly labeled optional price search; barcode lookup is unchanged. This supersedes earlier automatic photo-to-Shopping behavior. **Why:** The user chose visual matching accuracy over complete price coverage. History remains the starting screen, and Scan remains a camera-only action.
- Supported countries are the initial Lens/Shopping intersection in `shared/shopping.ts`; US is the default. Unsupported countries return an explicit error without a US fallback. Country targeting is not a shipping guarantee.
- Prices are actual provider results, not checkout totals. Only matching-title prices in the regional currency without detected financing/bundle conditions are sorted. All titles/conditions must still be checked at the retailer; results are not exhaustive or verified seller endorsements.
- Photos are resized/re-encoded locally and server-side; server-side metadata is stripped. Device credentials are verified before photo uploads, independently of RevenueCat. Private Supabase Storage holds temporary photos with 2-minute signed links; photos are deleted after identification, with startup/periodic cleanup for failed deletions. The server-only Supabase secret must never enter client bundles. No old database data or local History is deleted by this migration.
- Subscription status is server-cached for up to five minutes (bounded by expiration); regular refreshes reuse it, while purchases/restores explicitly refresh. The user requested avoiding subscription checks on every scan. Revocations can take up to five minutes to appear; never extend stale access when verification fails.
- Settings has a Photo & Shopping Privacy disclosure with provider links. Accepted camera photos trigger identification without a separate consent screen. Native permission-string changes require a new native build. The existing hosted general privacy policy is external to this repository.
- `shopping_photos` is defined in `shared/schema.ts`. Post-merge setup installs dependencies and applies the development schema. No production DDL runs on application startup.
- `npm run test:shopping` covers schema validation, result normalization and API guardrails. Use real development API smoke checks for provider compatibility; do not log keys, image URLs or provider bodies.

## Overview

Seller Scan is a mobile-first product scanning and profit analysis app for Amazon sellers. Users can scan product barcodes (or search by ASIN/UPC), view detailed product data (pricing, BSR rankings, competitor offers, alerts), and calculate profitability for reselling on Amazon FBA/FBM. The app uses Expo (React Native) for the frontend and Express.js for the backend API server.

The app uses **Keepa API** as the sole data source for all Amazon product data (pricing, BSR, offers, alerts) and historical price/sales rank charts. The Rainforest API has been fully removed. `lib/mock-data.ts` provides TypeScript interfaces and helper functions (calculateProfit, formatCurrency, etc.) but no longer serves as a data fallback.

## User Preferences

Default scan results to “Most accurate” (product-name matching and provider relevance, not a guarantee of visual identity). Retain optional low-to-high and high-to-low price sorting. Reset to accuracy for newly loaded results.

Preferred communication style: Simple, everyday language.

Preserve the user's existing Expo CLI login during startup, dependency installs, merges, and maintenance. Do not run Expo logout, replace the session with a managed account, delete Expo authentication state, or change its home directory without asking the user first. Never copy authentication files into the project or Git.

**Why:** The user explicitly asked not to be logged out again after repeated Expo Go sign-in problems. If Expo requires fresh authentication, explain that rather than silently switching accounts.

## System Architecture

### Frontend (Expo / React Native)

- **Framework**: Expo SDK 58 with React Native 0.88 (New Architecture is mandatory). Preview with stock Expo Go 58.
- **Routing**: `expo-router` with file-based routing. No auth gate — users go straight to the app. Tab navigation lives in `app/(tabs)/` with four tabs: Scan (barcode camera), Search, History, and Settings. Product detail pages are at `app/product/[asin].tsx`. Paywall is at `app/paywall.tsx` (modal)
- **No User Accounts**: No sign-in, no user accounts. The app is fully anonymous. Subscription status is managed via Apple's non-consumable/subscription purchases (StoreKit/RevenueCat). Auth context (`lib/auth-context.tsx`) manages device state only (isPaid, scanCount, freeScansLeft)
- **Anti-Abuse**: Device fingerprint via `lib/device-id.ts` stored in SecureStore (persists across app reinstalls on iOS). Device ID sent with scan recording. Server tracks scans per device in `device_scans` table, preventing users from getting more free scans by reinstalling the app
- **State Management**: `@tanstack/react-query` for server state (configured in `lib/query-client.ts`), React `useState` for local UI state, and `AsyncStorage` for persisting scan history locally on-device
- **UI**: Custom components with no external UI library. Light theme with a clean, professional color system defined in `constants/colors.ts`. Uses `expo-camera` for barcode scanning, `expo-haptics` for tactile feedback, `expo-image` for optimized image rendering, and `react-native-reanimated` for animations
- **Fonts**: Inter font family (400, 500, 600, 700 weights) loaded via `@expo-google-fonts/inter`
- **Key Components**:
  - `QuickInfoPanel` - Product overview with cost input
  - `ProfitCalculatorPanel` - Detailed profit/ROI/margin breakdown
  - `AlertsPanel` - Eligibility, hazmat, IP, oversize warnings
  - `OffersPanel` - Competitor seller listings
  - `ChartsPanel` - Price and rank history charts (SVG-based)
  - `RanksPricesPanel` - BSR and pricing across time ranges
  - `CollapsiblePanel` - Reusable accordion container

### Backend (Express.js)

- **Framework**: Express 5 running on Node.js
- **Entry Point**: `server/index.ts` - Sets up CORS (supports Replit domains and localhost), JSON parsing, and serves static web builds in production
- **Routes**: `server/routes/device.ts` handles device status (`POST /api/device/status`) and scan recording (`POST /api/device/record-scan`). `server/routes/keepa.ts` handles product lookup by ASIN, UPC, search, chart data, and token status. All prefixed with `/api`
- **Services**: `server/services/keepa.ts` (Keepa API integration - full product data, chart history, search, UPC/barcode lookup, transformation to ProductData format. Note: `fetchKeepaOffers` exists but current API plan doesn't support detailed seller listings)
- **Storage**: `server/storage.ts` - PostgreSQL-backed `DatabaseStorage` using Drizzle ORM. Handles device scan count tracking via `device_scans` table
- **Build**: Server is bundled with esbuild for production (`server_dist/`)

### Data Layer

- **Schema**: Defined in `shared/schema.ts` using Drizzle ORM with PostgreSQL dialect. `device_scans` table tracks scan counts per device ID. `users` table exists but is no longer used for authentication. Uses `drizzle-zod` for validation schemas
- **Database**: PostgreSQL configured via `DATABASE_URL` environment variable. Drizzle Kit handles migrations (`drizzle.config.ts` outputs to `./migrations`)
- **Mock Data**: `lib/mock-data.ts` exports TypeScript interfaces (ProductData, PricePoint, RankPoint, Competitor, Alert) and helper functions (`calculateProfit`, `formatCurrency`, `formatBSR`, `estimateSalesPerDay`). Product data now comes entirely from Keepa API
- **Local Storage**: Photo scans are automatically saved locally in History, including failed/no-match scans, a small photo copy, and result snapshots. Latest 50 scans, newest first; refinements update the same entry. Reopening does not re-query providers; saved price timestamps remain visible. Legacy ASIN history storage is preserved separately.

### API Communication

- `lib/query-client.ts` provides `apiRequest()` for making authenticated API calls to the Express backend. The base URL is derived from `EXPO_PUBLIC_DOMAIN` environment variable
- The query client includes a `getQueryFn` factory for TanStack Query with configurable 401 handling

### Build & Development

- **Dev Mode**: Two processes run simultaneously - Expo dev server (`expo:dev`) and Express API server (`server:dev` via tsx)
- **Production Build**: Custom build script (`scripts/build.js`) starts Metro bundler, fetches the web bundle, and saves static files. Server is built with esbuild
- **Deployment Scripts**: `db:push` for pushing schema changes to PostgreSQL

## External Dependencies

- **PostgreSQL**: Primary database, connected via `DATABASE_URL` env var. Used with Drizzle ORM for schema management and queries
- **Expo Services**: Camera permissions, haptic feedback, image handling, splash screen, fonts - all via Expo SDK modules
- **AsyncStorage**: `@react-native-async-storage/async-storage` for on-device persistence of scan history
- **TanStack React Query**: Server state management and caching
- **Replit Environment**: The app is designed to run on Replit, using `REPLIT_DEV_DOMAIN`, `REPLIT_DOMAINS`, and `REPLIT_INTERNAL_APP_DOMAIN` environment variables for URL configuration and CORS
- **Keepa API**: Sole data source for all Amazon product data (pricing, BSR, alerts, images, UPC) and historical price/sales rank charts (180 days). Budget: ~20 tokens/min (€49/month plan), **1 token per product lookup** (optimized from 3). Detailed seller listings not available on current plan (`offersSuccessful: false`); seller counts come from stats data in base call. ~28,800 lookups/day capacity. Env var: `KEEPA_API_KEY`
- **RevenueCat**: Subscription management via `react-native-purchases` SDK. Works in Expo Go (Preview API Mode). API key served from backend endpoint `GET /api/config/revenuecat` (reads `REVENUECAT_API_KEY` secret). SDK initialized in `lib/auth-context.tsx` on app startup. Purchase/restore flows in `lib/revenuecat.ts`. Entitlement name: "pro" or "Pro". Paywall at `app/paywall.tsx`, restore also in `app/(tabs)/settings.tsx`
- **Caching Strategy**: Product+chart data cached 30min server-side (single unified cache), not-found cached 10min, search results cached 15min, plus client-side product cache (`lib/product-cache.ts`). Critical for supporting 1,000 users on limited API token budget
- **Rate Limiting**: Global token bucket in `server/routes/keepa.ts` — rolling 60s window, max 18 API calls/min (2 token buffer below Keepa's 20/min limit). Requests that exceed the limit queue and wait (up to 15s) instead of being rejected. Cache hits bypass the limiter entirely. Rate limiter status exposed via `/api/keepa/tokens` endpoint