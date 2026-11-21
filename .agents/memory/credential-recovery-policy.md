---
name: Device credential recovery
description: Security boundary for recovery without personal sign-in.
---
Do not replace a registered secret, grant access, or reset the free allowance based only on a device ID. Recover from an intact locally saved credential pair; if the secret is already missing, require a separately verified recovery method.

**Why:** A device ID alone is not proof of ownership. Automatic secret replacement would let another caller take over an existing customer.

**How to apply:** Preserve existing customer identity when migrating local storage. Keep identity migration separate from RevenueCat restore and never infer subscription access from local recovery state.
