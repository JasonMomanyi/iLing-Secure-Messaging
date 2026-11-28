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

CREATE TABLE IF NOT EXISTS payment_orders (
  id TEXT PRIMARY KEY,
  recipient_hash TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  method TEXT NOT NULL,
  amount_kes INTEGER NOT NULL,
  amount_usd_cents INTEGER NOT NULL,
  payer_phone TEXT,
  merchant_number TEXT NOT NULL DEFAULT '254794463828',
  external_ref TEXT,
  checkout_request_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  mode TEXT NOT NULL DEFAULT 'direct_send_money',
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_payment_recipient ON payment_orders(recipient_hash);
CREATE INDEX IF NOT EXISTS idx_payment_checkout ON payment_orders(checkout_request_id);

CREATE TABLE IF NOT EXISTS pro_passes (
  recipient_hash TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  pass_token TEXT NOT NULL,
  order_id TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  expires_at INTEGER NOT NULL,
  updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);
