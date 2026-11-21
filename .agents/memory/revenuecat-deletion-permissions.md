---
name: RevenueCat deletion permissions
description: Customer deletion requires permissions absent from the managed connection.
---
Do not assume RevenueCat lookup access permits customer deletion. The managed connection's requested OAuth scopes include customer read access but not customer write access; reconnecting with that same scope set cannot fix deletion.

**Why:** Live probes returned a normal missing-customer response for GET and an authorization error for DELETE. The provider documents `customer_information:customers:read_write` for deletion.

**How to apply:** Verify the current requested scopes before proposing reconnection. If write access remains absent, use a separately scoped server-only credential through the secure secrets flow. Never claim successful mocked deletion tests prove live provider access.

Treat RevenueCat's successful DELETE as acceptance, not confirmed erasure.

**Why:** Official documentation and a live disposable-customer test showed that deletion is asynchronous; customers can remain retrievable immediately after DELETE.

**How to apply:** Confirm a subsequent GET returns 404 before reporting completed deletion. Keep failed or still-visible records retryable rather than discarding the local job.
