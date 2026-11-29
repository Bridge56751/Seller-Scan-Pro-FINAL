---
name: Expo camera focus semantics
description: Expo iOS focus flags are counterintuitive; preserve continuous autofocus.
---

In the installed Expo camera version, `autofocus="off"` maps to continuous autofocus; `"on"` performs a single focus and then locks. A temporary refocus action must return to continuous mode.

**Why:** Checking the SDK's native implementation during a close-focus complaint revealed that permanently enabling `"on"` would make ongoing barcode focusing worse, not better.

**How to apply:** Recheck the installed SDK semantics before changing focus flags. Browser previews cannot establish native focusing quality or overcome hardware minimum focus distance.

Native camera rotation changes require a rebuilt iOS binary, not a JavaScript refresh or backend publication.

**Why:** Expo Go uses its own compiled camera module; a project-level native dependency patch cannot change that binary. A portrait app setting alone does not prove the camera preview respects orientation locks.

**How to apply:** Verify rotation on a freshly built iPhone app; disclose when only patch application and TypeScript checks were possible.

After a barcode is detected, the barcode camera is remounted (new key) the next time its tab gains focus — once per scan, not on every tab switch.

**Why:** On 2026-11-28 the user reported that the first barcode scan worked but later scans detected nothing. This started after results began opening on top of History, so the camera's tab was hidden by a tab switch instead of a stack push. That cause was not confirmed on a device; a fresh camera was the safe fix. "Scan Again" also used `replace` to the Barcode tab, which stacked a second tabs navigator with a second camera.

**How to apply:** Do not navigate to a tab route with `replace` from a root stack screen; go back and navigate instead. If a "camera works once" report recurs, confirm on a device whether the native view was detached.
