-- Launch changes for "Spread the knowledge": gift links, preset gift notes, trial invites, and
-- promo credits that expire.
-- Apply after 0001 with: wrangler d1 migrations apply mathviz --local|--remote

-- A trial account is one that redeemed an invite. It stays "trial" until it has a paid purchase.
ALTER TABLE users ADD COLUMN trial_at INTEGER;        -- when an invite was redeemed (NULL: never)
ALTER TABLE users ADD COLUMN invited_by TEXT;         -- users.id of the inviter (for abuse review only; earns nothing)

-- The age screen stores ONE bit: 1 = said to be an adult. Never the birth year. An under-age
-- answer deletes the account instead of storing anything (see functions/_lib/age.js).
ALTER TABLE users ADD COLUMN adult INTEGER;           -- NULL: not asked yet; 1: adult

-- Promo lots (kinds 'trial' and 'bounty') stop being spendable at expires_at; what is left goes back to sys:promo.
ALTER TABLE lots ADD COLUMN expires_at INTEGER;       -- NULL: never expires

-- One row per trial invite. Only the hash of the code is stored: the link is shown once, when minted.
CREATE TABLE invites (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  inviter_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,          -- an unredeemed invite stops working here
  redeemed_by TEXT UNIQUE,              -- users.id; an account can redeem one invite, ever
  redeemed_at INTEGER,
  lot_id TEXT
);
CREATE INDEX invites_inviter ON invites(inviter_id, created_at);
CREATE INDEX invites_redeemed ON invites(redeemed_at);

-- Gifts: a preset note (an id from a fixed list, never free text) and, for gifts claimed through
-- a link, which link.
ALTER TABLE gifts ADD COLUMN note TEXT;
ALTER TABLE gifts ADD COLUMN link_id TEXT;

-- A gift waiting to be claimed through a single-use link. The credits sit in sys:gift_escrow
-- until someone claims them or the link expires and they go back to the sender's own lots.
CREATE TABLE gift_links (
  id TEXT PRIMARY KEY,                  -- also the journal id of the entry that made it
  code_hash TEXT NOT NULL UNIQUE,       -- SHA-256 of the code in the link; the code is shown once
  from_user TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  note TEXT,
  state TEXT NOT NULL DEFAULT 'open',   -- open | claimed | expired | cancelled | returned
  claimed_by TEXT,
  claimed_at INTEGER,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX gift_links_from ON gift_links(from_user, state);
CREATE INDEX gift_links_due ON gift_links(state, expires_at);

-- Which purchase lots the escrowed credits came from, so a refund or chargeback can follow them.
CREATE TABLE gift_link_lots (
  link_id TEXT NOT NULL,
  lot_id TEXT NOT NULL,
  ord INTEGER NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  PRIMARY KEY (link_id, lot_id)
);
CREATE INDEX gift_link_lots_lot ON gift_link_lots(lot_id);
