---
name: Expo navigation compatibility
description: SDK 58 tab-action and default-route behavior.
---

NativeTabs tab presses cannot be canceled with the classic navigator's `preventDefault`.

**Why:** The installed native navigator emits the event and then navigates unconditionally. Disabled native triggers instead emit a prevented tabPress without navigating; this supports the user's camera-only tab action.

**How to apply:** Preserve the action-only behavior for both native and classic tabs. Do not restore a Scan landing page to work around native event differences. Verify native behavior on a device rather than treating a browser check as equivalent.

Use `unstable_settings.anchor` with `backBehavior="initialRoute"` for a tab default.

**Why:** SDK 58 rejects the classic `initialRouteName` prop and warns on `unstable_settings.initialRouteName`; a default anchor with firstRoute back behavior also warns.

**How to apply:** Check installed navigation types before copying older Expo examples.

Scan results always sit on top of History, whichever tab started the scan.

**Why:** The user said leaving a scan dropped people on the Barcode tab, which confused them about which scanner they'd used and how to get back.

**How to apply:** Open results through the shared helper that switches to History before pushing results, so both the Back button and the iOS swipe-back land on History. "Scan Again" after a barcode scan still deliberately goes to the Barcode tab.

To return from a root-stack screen to a tab, use `router.dismissTo("/tab")`. Never use `replace`.

**Why:** In expo-router 58, `replace` from the results screen added a second tabs navigator, which also started a second camera. After two or three "Scan Again" taps, the camera failed. `dismissTo` closes the stack back to the existing tabs and then switches to the tab.
