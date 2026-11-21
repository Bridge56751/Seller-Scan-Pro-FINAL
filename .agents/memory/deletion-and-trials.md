---
name: Deletion and free trials
description: User-required anti-abuse boundary when deleting customer information.
---
Customer-information deletion must not reset the five free scans. The user explicitly wants enough anti-abuse data retained to prevent deletion-based trial resets.

**Why:** Deleting search history is not deleting an automatic customer account, but deleting every allowance record would enable repeated free trials.

**How to apply:** Disclose minimal retained credential proofs and used free allowance rather than claiming all data is erased. Keep deletion separate from Apple subscription cancellation. This is not protection against arbitrary identity rotation; do not imply DeviceCheck or App Attest is implemented.

The shared Supabase session pool has a small connection budget; run the full database-backed test suite sequentially rather than launching all test files simultaneously.

**Why:** Parallel tests exhausted the session pool even though individual tests passed.
