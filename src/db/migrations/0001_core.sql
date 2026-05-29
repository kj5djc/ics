-- Core schema: users, sessions, passkeys

CREATE TABLE IF NOT EXISTS users (
  id                              SERIAL PRIMARY KEY,
  username                        TEXT,
  email                           TEXT UNIQUE NOT NULL,
  password_hash                   TEXT NOT NULL,
  email_verified                  BOOLEAN NOT NULL DEFAULT FALSE,
  verification_token              TEXT,
  verification_token_expires_at   TIMESTAMPTZ,
  reset_token                     TEXT,
  reset_token_expires_at          TIMESTAMPTZ,
  current_challenge               TEXT,
  created_at                      TIMESTAMPTZ DEFAULT NOW(),
  updated_at                      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_verification_token ON users (verification_token);
CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users (reset_token);

CREATE TABLE IF NOT EXISTS "session" (
  "sid"    VARCHAR NOT NULL COLLATE "default",
  "sess"   JSON NOT NULL,
  "expire" TIMESTAMP(6) NOT NULL,
  PRIMARY KEY ("sid")
);
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");

CREATE TABLE IF NOT EXISTS passkeys (
  id          TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key  BYTEA NOT NULL,
  counter     BIGINT NOT NULL DEFAULT 0,
  device_type TEXT,
  backed_up   BOOLEAN DEFAULT FALSE,
  transports  TEXT[],
  name        TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_passkeys_user_id ON passkeys (user_id);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
