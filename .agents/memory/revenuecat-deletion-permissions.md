---
name: RevenueCat deletion permissions
description: Customer deletion requires permissions absent from the managed connection.
---
Do not assume RevenueCat lookup access permits customer deletion. The managed connection's requested OAuth scopes include customer read access but not customer write access; reconnecting with that same scope set cannot fix deletion.

**Why:** Live probes returned a normal missing-customer response for GET and an authorization error for DELETE. The provider documents `customer_information:customers:read_write` for deletion.

**How to apply:** Verify the current requested scopes before proposing reconnection. If write access remains absent, use a separately scoped server-only credential through the secure secrets flow. Never claim successful mocked deletion tests prove live provider access.
