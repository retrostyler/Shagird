-- Apply only to the dedicated Shagird Neon database. Idempotent.
CREATE TABLE IF NOT EXISTS shagird_profiles (
  user_id text PRIMARY KEY,
  language text NOT NULL DEFAULT 'hi-IN',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(user_id) BETWEEN 1 AND 256)
);
CREATE TABLE IF NOT EXISTS shagird_records (
  user_id text NOT NULL,
  id uuid NOT NULL,
  session jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  CHECK (jsonb_typeof(session) = 'object'),
  CHECK (octet_length(session::text) <= 720000)
);
CREATE INDEX IF NOT EXISTS shagird_records_recent_idx ON shagird_records(user_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS shagird_ai_cache (
  user_id text NOT NULL,
  cache_key text NOT NULL,
  response jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, cache_key),
  CHECK (length(cache_key) = 64),
  CHECK (octet_length(response::text) <= 65536)
);
CREATE INDEX IF NOT EXISTS shagird_ai_cache_expiry_idx ON shagird_ai_cache(user_id, expires_at);

-- Set the authenticated UID transaction-locally in every application query.
-- Explicit WHERE user_id predicates are also used even if the DB role bypasses RLS.
ALTER TABLE shagird_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shagird_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE shagird_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE shagird_records FORCE ROW LEVEL SECURITY;
ALTER TABLE shagird_ai_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE shagird_ai_cache FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS shagird_profile_owner ON shagird_profiles;
CREATE POLICY shagird_profile_owner ON shagird_profiles USING (user_id = current_setting('app.shagird_uid', true)) WITH CHECK (user_id = current_setting('app.shagird_uid', true));
DROP POLICY IF EXISTS shagird_record_owner ON shagird_records;
CREATE POLICY shagird_record_owner ON shagird_records USING (user_id = current_setting('app.shagird_uid', true)) WITH CHECK (user_id = current_setting('app.shagird_uid', true));
DROP POLICY IF EXISTS shagird_cache_owner ON shagird_ai_cache;
CREATE POLICY shagird_cache_owner ON shagird_ai_cache USING (user_id = current_setting('app.shagird_uid', true)) WITH CHECK (user_id = current_setting('app.shagird_uid', true));
REVOKE ALL ON shagird_profiles, shagird_records, shagird_ai_cache FROM PUBLIC;
