---
name: App Review receipt errors
description: Why Apple's reviewer saw "purchased product was missing in the receipt" and how the app must respond.
---
Apple's App Review rejected the app after its sandbox purchase failed with RevenueCat's "The receipt is not valid. The purchased product was missing in the receipt" error (RevenueCat codes 8/9). RevenueCat setup was verified as correct (bundle ID, In-App Purchase key, product, entitlement and current offering all matched).

**Why:** RevenueCat documents this as mostly an Apple sandbox / App Store Connect issue (subscription not submitted with the app version, agreements, or sandbox glitches), not an integration bug. The app previously showed the raw StoreKit text and never re-synced, so a charged reviewer stayed locked out.

**How to apply:** On receipt errors, sync purchases once (never buy again), keep the purchase pending, verify on the server, and show plain wording. For rejections, check App Store Connect first: subscription attached to the version, Paid Apps Agreement active, then resubmit with reviewer notes.
