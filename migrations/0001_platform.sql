-- Platform schema for D1 (SQLite). Apply with: wrangler d1 migrations apply mathviz --local|--remote
-- Money-like amounts are INTEGER micro-credits (see functions/_lib/config.js). Times are unix seconds.
-- Trigger bodies use upper-case BEGIN/END on purpose: some wrangler versions mis-split lower-case ones.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,            -- public account code: the referral code and the gift address
  display_name TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  last_login_at INTEGER,
  referred_by TEXT,                     -- users.id of the referrer, set only when the account is created
  signup_ip_hash TEXT,                  -- keyed hash, never the address
  frozen TEXT,                          -- NULL, or why: 'dispute', 'fraud_warning', 'admin', 'locked'
  deleted_at INTEGER
);

CREATE TABLE identities (
  provider TEXT NOT NULL,               -- google | github | x | facebook | instagram | ethereum
  subject TEXT NOT NULL,                -- the provider's stable id, or the lower-case wallet address
  user_id TEXT NOT NULL REFERENCES users(id),
  display TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider, subject)
);
CREATE INDEX identities_user ON identities(user_id);

CREATE TABLE sessions (
  id_hash TEXT PRIMARY KEY,             -- SHA-256 of the cookie value; the value itself is never stored
  user_id TEXT NOT NULL REFERENCES users(id),
  csrf TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,          -- absolute end
  reauth_at INTEGER NOT NULL            -- last time an identity was proved in this session
);
CREATE INDEX sessions_user ON sessions(user_id);

-- One row per sign-in attempt in flight (OAuth state or SIWE nonce). Deleted on first use.
CREATE TABLE auth_tx (
  key_hash TEXT PRIMARY KEY,            -- SHA-256 of 'oauth:'+state or 'siwe:'+nonce
  kind TEXT NOT NULL,
  provider TEXT NOT NULL,
  verifier TEXT,
  nonce TEXT,
  binding_hash TEXT NOT NULL,           -- SHA-256 of the browser-binding cookie
  intent TEXT NOT NULL DEFAULT 'login', -- login | link | reauth
  user_id TEXT,
  ref_code TEXT,
  return_to TEXT,
  data TEXT,
  expires_at INTEGER NOT NULL
);
CREATE INDEX auth_tx_exp ON auth_tx(expires_at);

CREATE TABLE rate (
  key TEXT NOT NULL,
  win INTEGER NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (key, win)
);

CREATE TABLE audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  user_id TEXT,
  event TEXT NOT NULL,
  detail TEXT
);
CREATE INDEX audit_user ON audit(user_id, at);

-- A batch aborts (and rolls back) when a row with ok <> 1 is inserted here. Each batch ends by
-- emptying the table. This is how a D1 batch is made conditional on what the code read earlier.
CREATE TABLE guard (ok INTEGER NOT NULL CHECK (ok = 1));

-- ---------------------------------------------------------------------------------------------
-- Ledger: double entry, append only.
-- ---------------------------------------------------------------------------------------------
CREATE TABLE ledger_heads (
  user_id TEXT PRIMARY KEY,
  seq INTEGER NOT NULL DEFAULT 0,       -- bumped by every change to this user's lots, holds or debt
  avail INTEGER NOT NULL DEFAULT 0 CHECK (avail >= 0),   -- cache of SUM(lots.remaining)
  held INTEGER NOT NULL DEFAULT 0 CHECK (held >= 0),     -- cache of open holds
  debt INTEGER NOT NULL DEFAULT 0 CHECK (debt >= 0)      -- owed after a clawback found too little
);

CREATE TABLE journal (
  id TEXT PRIMARY KEY,
  idem_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,                   -- purchase | hold | capture | release | gift | refund | dispute | restore | bounty | bounty_void | adjust | settle | forfeit
  user_id TEXT,
  ref TEXT,
  memo TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX journal_user ON journal(user_id, created_at);

CREATE TABLE postings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  journal_id TEXT NOT NULL REFERENCES journal(id),
  account TEXT NOT NULL,                -- u:avail | u:held | u:debt | sys:stripe | sys:revenue | sys:refund | sys:dispute | sys:bounty | sys:adjust | sys:forfeit
  user_id TEXT,                         -- set for u:* accounts
  lot_id TEXT,
  amount INTEGER NOT NULL               -- signed; the postings of one journal row sum to zero
);
CREATE INDEX postings_journal ON postings(journal_id);
CREATE INDEX postings_user ON postings(user_id, account);

CREATE TRIGGER journal_no_update BEFORE UPDATE ON journal BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
CREATE TRIGGER journal_no_delete BEFORE DELETE ON journal BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
CREATE TRIGGER postings_no_update BEFORE UPDATE ON postings BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
CREATE TRIGGER postings_no_delete BEFORE DELETE ON postings BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;

CREATE TABLE lots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,                   -- purchase | gift | bounty | adjust
  amount INTEGER NOT NULL CHECK (amount >= 0),
  remaining INTEGER NOT NULL CHECK (remaining >= 0 AND remaining <= amount),
  clears_at INTEGER NOT NULL,           -- purchase lots: giftable and bounty-eligible only after this
  status TEXT NOT NULL DEFAULT 'active',-- active | refunded | disputed | void
  purchase_id TEXT,
  parent_lot_id TEXT,                   -- gift lots: the purchase lot the credits came from
  from_user_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX lots_user ON lots(user_id, remaining);
CREATE INDEX lots_parent ON lots(parent_lot_id);

CREATE TABLE holds (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  state TEXT NOT NULL DEFAULT 'open',   -- open | captured | released | expired
  job TEXT,
  idem_key TEXT NOT NULL UNIQUE,
  captured INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX holds_open ON holds(state, expires_at);
CREATE INDEX holds_user ON holds(user_id, state);

CREATE TABLE hold_lots (
  hold_id TEXT NOT NULL,
  lot_id TEXT NOT NULL,
  ord INTEGER NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  PRIMARY KEY (hold_id, lot_id)
);

CREATE TABLE gifts (
  id TEXT PRIMARY KEY,
  from_user TEXT NOT NULL,
  to_user TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX gifts_from ON gifts(from_user, created_at);
CREATE INDEX gifts_to ON gifts(to_user, created_at);

CREATE TABLE purchases (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,        -- price before tax
  currency TEXT NOT NULL,
  credits INTEGER NOT NULL,             -- micro-credits bought
  status TEXT NOT NULL DEFAULT 'created', -- created | paid | failed | expired
  stripe_session TEXT UNIQUE,
  payment_intent TEXT UNIQUE,
  charge_id TEXT,
  lot_id TEXT,
  clawed_refund INTEGER NOT NULL DEFAULT 0,
  clawed_dispute INTEGER NOT NULL DEFAULT 0,
  card_hash TEXT,                       -- keyed hash of Stripe's card fingerprint
  ip_hash TEXT,
  receipt_url TEXT,
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX purchases_user ON purchases(user_id, created_at);
CREATE INDEX purchases_card ON purchases(card_hash);
CREATE INDEX purchases_charge ON purchases(charge_id);

-- What Stripe has said about a payment, whatever order the events came in. Values only grow.
CREATE TABLE pi_facts (
  payment_intent TEXT PRIMARY KEY,
  refunded_cents INTEGER NOT NULL DEFAULT 0,  -- Stripe's amount_refunded (includes tax)
  charge_cents INTEGER NOT NULL DEFAULT 0,    -- the charge total it is a part of
  dispute_id TEXT,
  dispute_status TEXT,                  -- NULL | open | won | lost
  fraud_warning INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE stripe_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  done_at INTEGER
);

CREATE TABLE referrals (
  referee_id TEXT PRIMARY KEY,          -- one row per referee, ever
  referrer_id TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending',-- pending | qualified | paid | void
  purchase_id TEXT,
  eligible_at INTEGER,
  paid_at INTEGER,
  lot_id TEXT,
  void_reason TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX referrals_referrer ON referrals(referrer_id, state);
CREATE INDEX referrals_due ON referrals(state, eligible_at);

CREATE TABLE usage_daily (
  user_id TEXT NOT NULL,                -- '*' is the whole site
  day INTEGER NOT NULL,                 -- unix day
  micro INTEGER NOT NULL DEFAULT 0,
  requests INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
