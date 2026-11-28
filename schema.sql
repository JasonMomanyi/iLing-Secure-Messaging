CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,            -- Random UUID
  recipient_hash TEXT NOT NULL,   -- SHA-256 Hash of Recipient Public Key
  encrypted_blob TEXT NOT NULL,   -- The actual message (Base64)
  iv TEXT NOT NULL,               -- Initialization Vector for decryption
  session_key TEXT,               -- Encrypted Session Key (Base64)
  sender_fp TEXT,                 -- Sealed sender tag
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  ttl INTEGER DEFAULT 86400       -- Time to live in seconds (default 1 day)
);

CREATE INDEX IF NOT EXISTS idx_recipient ON messages(recipient_hash);

CREATE TABLE IF NOT EXISTS anonymous_licenses (
  token_hash TEXT PRIMARY KEY,
  tier TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  sandbox INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  issued_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stk_sessions (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  gateway TEXT NOT NULL,
  checkout_request_id TEXT,
  external_ref TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  result_desc TEXT,
  issued_key TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stk_checkout ON stk_sessions(checkout_request_id);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  license_hash TEXT NOT NULL,
  tier TEXT NOT NULL,
  preferred_channel TEXT NOT NULL,
  contact_handle TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);
