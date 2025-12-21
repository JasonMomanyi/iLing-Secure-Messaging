DROP TABLE IF EXISTS messages;

CREATE TABLE messages (
  id TEXT PRIMARY KEY,            -- Random UUID
  recipient_hash TEXT NOT NULL,   -- SHA-256 Hash of Recipient Public Key
  encrypted_blob TEXT NOT NULL,   -- The actual message (Base64)
  iv TEXT NOT NULL,               -- Initialization Vector for decryption
  session_key TEXT,               -- Encrypted Session Key (Base64) - For demo simplicity
  sender_fp TEXT,                 -- (Optional) Sender fingerprint for context
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  ttl INTEGER DEFAULT 86400       -- Time to live in seconds (default 1 day)
);

CREATE INDEX idx_recipient ON messages(recipient_hash);
