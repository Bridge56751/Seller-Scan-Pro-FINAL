BEGIN;
CREATE TABLE IF NOT EXISTS customer_deletions (
  device_hash text PRIMARY KEY,
  credential_hash text NOT NULL,
  free_scans_used integer NOT NULL CHECK (free_scans_used BETWEEN 0 AND 5),
  customer_id text,
  test_customer_id text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
ALTER TABLE customer_deletions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_deletions FROM anon, authenticated;
COMMIT;
