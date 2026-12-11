# Seller Scan - Replit Agent Guide

Barcode listing searches use SearchAPI's regular Google engine (one request), not the separate Google Shopping engine or Lens. Use priced organic results (direct store pages, explicit unambiguous currency prices only) plus the priced store listings Google returns on that same page (`inline_shopping`, opened via Google's offer page and labelled "View Offers on Google"). Do not invent prices from model numbers or scrape arbitrary pages. No store allowlist applies to barcode results. Photo Lens results are unchanged. **Why:** The user first chose regular Google because the separate Shopping engine returned poor barcode results (e.g. supplement and bicycle shops for an energy drink). Organic results alone then found 0–3 stores per scan, so the user approved adding the same page's shopping listings: "we just need realistic". Search-index prices are not verified live checkout prices.

## Current scope override

Marketplace selection: favor resale marketplaces (including eBay and Mercari), established retailers, and selected known official brand domains. Exclude Temu and unfamiliar destinations using actual URL hosts, not provider seller labels. Being listed does not verify an individual seller's authorization or authenticity. **Why:** The user wants comparable sources “like what a reseller would want to see.”

The released app is iOS-only. **Why:** The user stated, “this is only going to be an ios app.” Preserve web/Expo previews for development, but target iOS for production device-abuse protections.

The RevenueCat project for this app is **Seller Scan**, not **Lens Lingo**. Do not modify Lens Lingo when configuring or testing this app's billing. **Why:** The user explicitly identified Lens Lingo as another project.

RevenueCat testing uses a separate `REVENUECAT_TEST_STORE_API_KEY` in development Expo Go/web, with a separate persistent test-customer identity. Keep the existing Apple SDK key unchanged. The user approved development scanning for explicitly allowlisted test customers with server-verified active Test Store subscriptions. This is separate from paid status: it must never grant production access or bypass the 1,000/month and 10/minute limits. Keep tester identifiers in development-only configuration, not source code. Test-created search permits must also be unusable in production even if the database is shared. The test-key endpoint must reject production requests. The Seller Scan Pro paywall shows both Monthly and Yearly plans (Yearly selected by default, with a rounded-down "Save X%" from real store prices), chosen by package type from RevenueCat's current offering — never hardcoded product IDs, because re-pricing creates new App Store products (currently monthly 222 and yearly 333; 200 is inactive). Native purchase/restore on iOS; Expo Go/web previews use visibly labeled Test Store actions. Do not change external billing products or pricing without authorization. **Why:** The user requested a real paywall and then approved controlled Test Store scanning to test the app on their phone without a real purchase.

The user wants automatic device-ID authentication backed by Supabase, without collecting personal information or requiring email/password sign-in. Do not add account registration or login screens. Preserve the existing app name and UI; do not rename it Odo. Device/customer registrations use Supabase; the original database and local History remain intact. The free offer is five lifetime SUCCESSFUL scans per registered customer, shared between photo and barcode scans and enforced on the server. Failed, empty, canceled or undelivered scans do not use the allowance. Fresh device registration is still not physical-device attestation and can create fresh allowances. **Why:** The user explicitly corrected the sign-in approach and app name, then requested five successful scans shared across both scan types, with actual enforcement.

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

**Why:** The user subsequently chose “Proceed with SearchApi” and supplied the key securely. Keep only the OS camera permission before opening the camera (Apple rejected a custom pre-permission message). After capture and before the first upload, ask a separate one-time photo-processing consent; declining uploads nothing. Shoppers can withdraw it in Photo & Shopping Privacy, after which the next photo scan asks again. Canceling the camera must never upload a photo. Preserve the existing visual style.

Permission presentation: no custom popup before the camera opens. Keep full processing/privacy details in Photo & Shopping Privacy and a brief provider disclosure on the scan screen. Do not claim this implementation establishes legal compliance or App Store approval.

The user requested removal of Keepa, Amazon-hosted product images, and unpkg. Do not reconnect these providers or substitute mock data. The legacy Amazon-seller screens, charts and sample data were removed from the app (App Review flags disabled features). Subscription management remains available. The newer shopper-focused Seller Scan Pro paywall supersedes the old pause on presenting new subscriptions. Provider descriptions below are historical and do not describe currently enabled functionality.

**Why:** The user explicitly chose to disable product-data features for now when removing these services. Removing code does not cancel provider billing or existing Apple subscriptions.

## Current shopping implementation

- All provider-backed shopping routes require device credentials and enforce 1,000 started scans per customer per UTC calendar month and 10 per rolling minute using atomic Supabase reservations. Limits apply to free and paid customers. New attempts use cached server-verified RevenueCat production access; free customers receive five shared successful scans, reserved under the same database lock. Each identification includes one single-use price-search permit, so completion is not billed twice. Additional searches/refinements require paid access. Free usage never resets monthly or on subscription expiry. A free scan is settled only after its results are delivered to the phone; failures, cancellations and timeouts release the reservation. Abuse caps still count started attempts; denied requests and billing-verification failures consume nothing. Opening the camera without submitting or reopening History does not count. **Why:** The user requested scan caps plus enforced one-time free allowances, without a RevenueCat round trip for every scan.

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

Seller Scan is an iOS shopper app: scan a product by photo or barcode, see possible matches, and compare listed prices with links to buy. Expo (React Native) frontend, Express + TypeScript backend. Scans show a weak-connection notice at 10 seconds and fail with Retry at 20 seconds. The app is locked to light appearance because it has no dark color scheme.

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

### Backend (Express.js)

- **Framework**: Express 5 running on Node.js
- **Entry Point**: `server/index.ts` - Sets up CORS (supports Replit domains and localhost), JSON parsing, and serves static web builds in production
- **Routes**: `server/routes/device.ts` (device registration, status, billing, deletion) and `server/routes/shopping.ts` (photo identify, barcode, price search). All prefixed with `/api`
- **Services**: `server/services/` — SearchApi, Barcode Lookup, scan limits, photo storage, RevenueCat verification, customer deletion
- **Storage**: `server/storage.ts` - PostgreSQL-backed `DatabaseStorage` using Drizzle ORM. Handles device scan count tracking via `device_scans` table
- **Build**: Server is bundled with esbuild for production (`server_dist/`)

### Data Layer

- **Schema**: Defined in `shared/schema.ts` using Drizzle ORM with PostgreSQL dialect. `device_scans` table tracks scan counts per device ID. `users` table exists but is no longer used for authentication. Uses `drizzle-zod` for validation schemas
- **Database**: PostgreSQL configured via `DATABASE_URL` environment variable. Drizzle Kit handles migrations (`drizzle.config.ts` outputs to `./migrations`)
- **Local Storage**: Photo scans are automatically saved locally in History, including failed/no-match scans, a small photo copy, and result snapshots. Latest 50 scans, newest first; refinements update the same entry. Reopening does not re-query providers; saved price timestamps remain visible.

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
- **RevenueCat**: Subscription management via `react-native-purchases` SDK. Works in Expo Go (Preview API Mode). API key served from backend endpoint `GET /api/config/revenuecat` (reads `REVENUECAT_API_KEY` secret). SDK initialized in `lib/auth-context.tsx` on app startup. Purchase/restore flows in `lib/revenuecat.ts`. Entitlement name: "pro" or "Pro". Paywall at `app/paywall.tsx`, restore also in `app/(tabs)/settings.tsx`
