---
name: App Review receipt errors
description: Why Apple's reviewer saw "purchased product was missing in the receipt" and how the app must respond.
---
Real root cause of the Dec 2026 rejection: the user changed prices by creating new App Store products (monthly "222", yearly "333") and made the old "200" inactive, but the RevenueCat offering and the app still pointed at "200". The yearly plan was submitted to Apple but never shown in the app.

**Why:** App Store product IDs change whenever the user re-prices, and Apple reviews every submitted subscription, so it must be purchasable in the app.

**How to apply:** The paywall picks plans by package type (monthly/annual) from RevenueCat's current offering, never by hardcoded product IDs. When the user mentions new products or prices, update the RevenueCat offering packages (detach old product before attaching the new one from the same app) and confirm every submitted subscription appears on the paywall. On receipt errors (codes 8/9), sync purchases once, keep the purchase pending, verify on the server — never buy again.
