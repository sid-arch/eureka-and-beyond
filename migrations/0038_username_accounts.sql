-- Eureka and Beyond — Migration 0038: accounts without email.
-- Sites without email delivery let students sign up with a username and
-- password, plus a one-time recovery code (stored only as a PBKDF2 hash) for
-- resetting a forgotten password. Such accounts keep a placeholder address in
-- the required email column ending in "@accounts.invalid", which is never mailed.
-- Additive only.
ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN recovery_hash TEXT;
ALTER TABLE users ADD COLUMN recovery_salt TEXT;
ALTER TABLE users ADD COLUMN recovery_iterations INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users (username COLLATE NOCASE) WHERE username IS NOT NULL;
