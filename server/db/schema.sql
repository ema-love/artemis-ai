-- Artemis persistence schema.
--
-- One SQLite database, five tables. Ownership and cascade rules are expressed
-- in the schema itself, so a deleted user's data cannot be orphaned and
-- cross-user access has no path: a conversation belongs to a user, a message
-- belongs to a conversation, a saved item belongs to a user, and deleting the
-- parent deletes the children (ON DELETE CASCADE).
--
-- Passwords are stored only as scrypt hashes (never plaintext). Session tokens
-- are opaque random values; the token IS the row key, so a stolen database row
-- reveals a live token — which is why the DB file is gitignored and, in
-- production, would sit on an encrypted volume with restricted access.

PRAGMA journal_mode = WAL;      -- concurrent reads while writing; durable
PRAGMA foreign_keys = ON;       -- enforce the ownership graph

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  email_lower   TEXT NOT NULL UNIQUE,      -- identity, matched case-insensitively
  password_hash TEXT NOT NULL,
  preferences   TEXT NOT NULL DEFAULT '{}',-- JSON blob of non-sensitive prefs
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,             -- opaque 256-bit value
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,             -- epoch ms
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS conversations (
  id         TEXT PRIMARY KEY,
  user_id    TEXT REFERENCES users(id) ON DELETE CASCADE,  -- null = anonymous
  agent      TEXT NOT NULL,
  title      TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content         TEXT NOT NULL,
  metadata        TEXT NOT NULL DEFAULT '{}',
  created_at      TEXT NOT NULL,
  seq             INTEGER NOT NULL          -- ordering within a conversation
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, seq);

CREATE TABLE IF NOT EXISTS saved_items (
  id       TEXT PRIMARY KEY,
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type     TEXT NOT NULL,
  ref      TEXT NOT NULL,
  title    TEXT NOT NULL,
  summary  TEXT,
  meta     TEXT NOT NULL DEFAULT '{}',
  saved_at TEXT NOT NULL,
  UNIQUE (user_id, type, ref)               -- idempotent saves
);
CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_items(user_id, saved_at DESC);
