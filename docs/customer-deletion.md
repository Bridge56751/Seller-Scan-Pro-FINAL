# Customer information deletion

Settings has a destructive confirmation and Apple subscription-management link.
The request uses the existing device ID and secret, never a client-supplied
RevenueCat customer ID. Normal registration and new scans are blocked after acceptance.
The app unmounts scanning and billing providers, detaches the native billing identity,
and clears history, consent/review/pending-purchase state and query caches.

The backend waits five minutes for existing scans and short-lived photo links, then
deletes both mapped RevenueCat customers and the Supabase customer row. Foreign-key
cascades remove usage, reservations and permits. Failed provider deletions remain
pending and retry every minute; a failure is never reported as completion.
The user can reopen the app to check status. Normal completion is within ten minutes;
an outage can take longer. The backend must remain available for processing.

Retained anti-abuse data: hashed device ID and credential, free-success count (0–5),
request/completion timestamps, while the free-trial program operates. Once complete,
no RevenueCat/customer IDs remain in this record. The local credential is retained to
authenticate retries and voluntary return. Returning explicitly creates a fresh
customer ID with the used free allowance carried forward. This is not DeviceCheck:
rotation of the device identity can still bypass it. Do not describe it as anonymous
or as deleting every record.

Apple subscriptions are NOT cancelled. Store transactions and external provider
retention are governed by their policies. The existing automatic temporary-photo
cleanup remains responsible for unlinked uploads; deletion does not erase
infrastructure backups/logs or third-party processing logs.

## Release steps
- Run `npx tsx scripts/setup-customer-deletion.ts` against the intended Supabase
  environment before deploying this code. It creates a new RLS-protected table only.
- Publish the backend and ship a new native build.
- Update the separately hosted privacy policy with this retention and deletion
  description. The in-app supplementary disclosure is updated; the external site
  is not changed by this repository.
- Check native RevenueCat logout and deletion using an isolated TestFlight test
  customer, then restore an existing Apple subscription into the new customer.
  Automated tests mock provider deletion; they do not delete real purchasers.
- Monitor pending deletions and provider DELETE permissions. Persistent failures
  require operator intervention; the app offers the existing support contact.

RevenueCat requires `customer_information:customers:read_write` for deletion.
The managed connection requests customer read scopes only, so deletion uses
the server-only `REVENUECAT_DELETION_API_KEY` instead. Ensure this secret is
available to the published backend as well as the development server.
RevenueCat DELETE is asynchronous: a successful DELETE response is followed by
GET and only a 404 confirms erasure. Otherwise the worker keeps the request pending.

`npx tsx scripts/test-live-customer-deletion.ts` explicitly creates disposable
customers in both services and verifies actual provider absence and database
cleanup. It never accepts an existing customer ID as input. The test advances only
its own fixture's waiting period; it does not test the timer's real five-minute wait.
