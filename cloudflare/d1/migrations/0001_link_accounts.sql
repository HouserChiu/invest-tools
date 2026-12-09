-- Link local users to shared aitrd.xyz accounts (see src/worker/lib/auth.mjs).
ALTER TABLE users ADD COLUMN account_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_account_id ON users(account_id);
