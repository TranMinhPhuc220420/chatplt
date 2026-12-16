-- Accounts for sign-in / sign-up (src/lib/auth/users.ts, d1Store).
-- Emails are stored lowercased by the app; NOCASE guards against any that aren't.
CREATE TABLE IF NOT EXISTS users (
  id            TEXT    PRIMARY KEY,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email);
