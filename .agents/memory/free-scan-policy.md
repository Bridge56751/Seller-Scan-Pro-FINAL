---
name: Free scan policy
description: Shared successful-scan allowance requested by the user.
---
Offer five successful scans total across barcode and photo scans, then require Pro for further scans. Failed, empty, canceled and undelivered (phone timed out) scans do not consume the free allowance.

**Why:** The user explicitly requested five SUCCESSFUL scans shared between both scanning methods, replacing the separate one-per-type allowance. The phone gives up at 20 seconds, so a scan the server finished but never delivered must not count.

**How to apply:** Keep success accounting server-authoritative and reserve concurrent capacity before calling providers. Settle success only after the response finishes; release on a closed connection. Pending reservations keep the cap enforced during the short settle gap, so tests must wait briefly before reading the remaining count. Abuse limits still count attempts.

Paywall timing (user's choice, 2026-11-28): show it about 3 seconds after the results of the last free scan load, once per scan. When no free scans are left, the Scan action opens the paywall instead of the camera, and the Barcode tab shows an upgrade card instead of the camera. Never auto-open the paywall when a tab gains focus: closing the modal refocuses the tab and would reopen it in a loop.
