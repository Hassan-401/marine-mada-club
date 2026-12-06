-- Round 5: the site is members-only.
--  * Admins are either the owner or office staff ("إداري"): office staff do almost
--    everything (approve bookings, players, fees) except manage staff accounts and settings.
--  * A booking ("reserve your place") is approved by the office after a phone call;
--    only then can the player create an account, with the same phone number.
--  * Staff (coaches / office) register from a separate link; the owner confirms each one.

ALTER TABLE users ADD COLUMN admin_level TEXT CHECK (admin_level IN ('owner','office'));
UPDATE users SET admin_level = 'owner' WHERE role = 'admin';

CREATE TABLE leads_new (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  birth_year  INTEGER,
  phone       TEXT NOT NULL,
  note        TEXT,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','approved','registered','closed')),
  player_id   TEXT,                   -- the account created from this booking
  locale      TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
INSERT INTO leads_new (id, name, birth_year, phone, note, status, locale, created_at)
  SELECT id, name, birth_year, phone, note, status, locale, created_at FROM leads;
DROP TABLE leads;
ALTER TABLE leads_new RENAME TO leads;
CREATE INDEX idx_leads_status ON leads(status, created_at);
CREATE INDEX idx_leads_phone ON leads(phone);

CREATE TABLE staff_signups (          -- a staff member's self-registration, waiting for the owner
  user_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
