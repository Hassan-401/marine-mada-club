-- ════════════════════════════════════════════════════════════════════
--  Marine Mada Football Academy — Cloudflare D1 (SQLite) schema
--    npm run db:migrate:local   /   npm run db:migrate:remote
--
--  Security model: D1 has no row-level security, so every query runs
--  through the Worker's service layer (src/services), which scopes rows by
--  the caller's role:
--    admin  → all rows
--    coach  → rows whose team_id is in coach_teams for that coach
--    player → only their own players row (players.user_id)
--  IDs are opaque random strings (never sequential) to prevent enumeration.
--
--  Bilingual content: columns ending in _i18n hold JSON {"en": …, "ar": …}.
--  The value may be a string, a list or a list of objects. Readers fall back
--  to the other language when one is missing (src/server/i18n.ts).
-- ════════════════════════════════════════════════════════════════════

PRAGMA foreign_keys = ON;

-- ── Identity & auth ──────────────────────────────────────────────────
CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('admin','coach','player')),
  phone         TEXT NOT NULL UNIQUE, -- sign-in identifier, normalised (src/lib/phone.ts)
  email         TEXT COLLATE NOCASE,
  password_hash TEXT,                 -- pbkdf2$iterations$salt$hash; null until an invite is accepted
  name_i18n     TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('active','invited','suspended')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  last_login_at TEXT
);

CREATE TABLE auth_sessions (          -- cookie holds a random token; only its SHA-256 is stored
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  expires_at  TEXT NOT NULL,
  ip          TEXT,
  user_agent  TEXT
);
CREATE INDEX idx_auth_sessions_user ON auth_sessions(user_id);

CREATE TABLE auth_tokens (            -- one-time invite / password-reset links (SHA-256 of token)
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('invite','reset')),
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_auth_tokens_user ON auth_tokens(user_id);

CREATE TABLE rate_limits (            -- fixed-window counters (login, public forms)
  key          TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL
);

CREATE TABLE parents (               -- guardians: contact records only (players sign in, not parents)
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  phone        TEXT NOT NULL,
  email        TEXT,
  relationship TEXT NOT NULL CHECK (relationship IN ('Father','Mother','Guardian')),
  joined_at    TEXT NOT NULL
);

CREATE TABLE coaches (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  slug              TEXT NOT NULL UNIQUE,
  title_i18n        TEXT NOT NULL,
  photo             TEXT,             -- media slug (static) or media id (R2)
  years_experience  INTEGER NOT NULL DEFAULT 0,
  licenses_i18n     TEXT NOT NULL DEFAULT '{"en":[],"ar":[]}',
  specialties_i18n  TEXT NOT NULL DEFAULT '{"en":[],"ar":[]}',
  bio_i18n          TEXT,
  quote_i18n        TEXT,
  nationality_i18n  TEXT,
  is_public         INTEGER NOT NULL DEFAULT 1,
  sort_order        INTEGER NOT NULL DEFAULT 0
);

-- Staff shown on the website who do not sign in (administration, media…)
CREATE TABLE staff (
  id         TEXT PRIMARY KEY,
  name_i18n  TEXT NOT NULL,
  title_i18n TEXT NOT NULL,
  phone      TEXT,                    -- internal only, never published
  photo      TEXT,
  is_public  INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ── Club structure ────────────────────────────────────────────────
CREATE TABLE programs (
  id                TEXT PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  name_i18n         TEXT NOT NULL,
  ages_i18n         TEXT NOT NULL,
  min_age           INTEGER NOT NULL,
  max_age           INTEGER NOT NULL,
  tagline_i18n      TEXT,
  summary_i18n      TEXT,
  description_i18n  TEXT,
  sessions_per_week INTEGER NOT NULL,
  session_minutes   INTEGER NOT NULL,
  squad_size_i18n   TEXT,
  monthly_fee       INTEGER NOT NULL,
  currency          TEXT NOT NULL DEFAULT 'EGP',
  objectives_i18n   TEXT NOT NULL DEFAULT '{"en":[],"ar":[]}',
  schedule_i18n     TEXT NOT NULL DEFAULT '{"en":[],"ar":[]}',  -- [{day,time,focus,location}]
  image             TEXT,
  gallery_json      TEXT NOT NULL DEFAULT '[]',
  video             TEXT,
  color             TEXT,
  sort_order        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE program_coaches (
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  coach_id   TEXT NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (program_id, coach_id)
);

CREATE TABLE teams (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  name_i18n     TEXT NOT NULL,
  age_group     TEXT NOT NULL,        -- short label, e.g. the birth years "2013–15"
  program_id    TEXT REFERENCES programs(id) ON DELETE SET NULL,
  head_coach_id TEXT REFERENCES coaches(id) ON DELETE SET NULL,
  formation     TEXT,
  color         TEXT,
  season        TEXT NOT NULL,
  sort_order    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE coach_teams (            -- head + assistant assignments (drives coach scope)
  coach_id TEXT NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
  team_id  TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  role     TEXT NOT NULL DEFAULT 'assistant' CHECK (role IN ('head','assistant')),
  PRIMARY KEY (coach_id, team_id)
);
CREATE INDEX idx_coach_teams_team ON coach_teams(team_id);

CREATE TABLE players (
  id              TEXT PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,
  first_name_i18n TEXT NOT NULL,
  last_name_i18n  TEXT NOT NULL,
  dob             TEXT NOT NULL,
  number          INTEGER CHECK (number BETWEEN 1 AND 99),
  position        TEXT NOT NULL CHECK (position IN ('Goalkeeper','Defender','Midfielder','Forward')),
  role_i18n       TEXT,
  foot            TEXT CHECK (foot IN ('Right','Left','Both')),
  team_id         TEXT REFERENCES teams(id) ON DELETE SET NULL,
  program_id      TEXT REFERENCES programs(id) ON DELETE SET NULL,
  photo           TEXT,
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','trial','inactive')),
  medical_notes   TEXT,               -- staff + the player only
  joined_at       TEXT NOT NULL,
  user_id         TEXT UNIQUE REFERENCES users(id) ON DELETE SET NULL,   -- the player's own login
  monthly_fee     INTEGER             -- subscription override; NULL = the program's fee
);
CREATE INDEX idx_players_team ON players(team_id);

CREATE TABLE parent_players (         -- guardian ↔ players (siblings share a guardian)
  parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, player_id)
);
CREATE INDEX idx_parent_players_player ON parent_players(player_id);

CREATE TABLE player_coaches (
  player_id  TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  coach_id   TEXT NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, coach_id)
);
CREATE INDEX idx_player_coaches_coach ON player_coaches(coach_id);

-- ── Training & attendance ────────────────────────────────────────────
CREATE TABLE training_sessions (
  id            TEXT PRIMARY KEY,
  team_id       TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  coach_id      TEXT REFERENCES coaches(id) ON DELETE SET NULL,
  date          TEXT NOT NULL,
  start_time    TEXT NOT NULL,
  end_time      TEXT NOT NULL,
  location_i18n TEXT NOT NULL,
  type          TEXT NOT NULL,
  focus_i18n    TEXT,
  status        TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
  reminded_at   TEXT                  -- set once the 5-hour push reminder went out
);
CREATE INDEX idx_training_team_date ON training_sessions(team_id, date);
CREATE INDEX idx_training_date ON training_sessions(date);

CREATE TABLE attendance (
  id         TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
  player_id  TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  date       TEXT NOT NULL,           -- copy of the session date (fast monthly summaries)
  status     TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')),
  note_i18n  TEXT,
  marked_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
  marked_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (session_id, player_id)
);
CREATE INDEX idx_attendance_player_date ON attendance(player_id, date);
CREATE INDEX idx_attendance_date ON attendance(date);

-- ── Development ──────────────────────────────────────────────────────
CREATE TABLE assessments (
  id           TEXT PRIMARY KEY,
  player_id    TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  coach_id     TEXT REFERENCES coaches(id) ON DELETE SET NULL,
  date         TEXT NOT NULL,
  period_i18n  TEXT NOT NULL,
  scores_json  TEXT NOT NULL,         -- {"ballControl":86,...} 14 skills, 0–100
  summary_i18n TEXT,
  published    INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_assessments_player ON assessments(player_id, date);

CREATE TABLE development_goals (
  id         TEXT PRIMARY KEY,
  player_id  TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  title_i18n TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('technical','physical','tactical','mental')),
  progress   INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  target     TEXT,
  created_by TEXT REFERENCES coaches(id) ON DELETE SET NULL,
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','achieved'))
);
CREATE INDEX idx_goals_player ON development_goals(player_id);

CREATE TABLE coach_feedback (
  id           TEXT PRIMARY KEY,
  player_id    TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  coach_id     TEXT REFERENCES coaches(id) ON DELETE SET NULL,
  date         TEXT NOT NULL,
  context_i18n TEXT,
  body_i18n    TEXT NOT NULL,
  tags_i18n    TEXT NOT NULL DEFAULT '{"en":[],"ar":[]}'
);
CREATE INDEX idx_feedback_player ON coach_feedback(player_id, date);

CREATE TABLE player_milestones (
  id               TEXT PRIMARY KEY,
  player_id        TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  kind             TEXT NOT NULL,
  title_i18n       TEXT NOT NULL,
  description_i18n TEXT,
  date             TEXT NOT NULL
);
CREATE INDEX idx_milestones_player ON player_milestones(player_id);

CREATE TABLE journey_events (
  id          TEXT PRIMARY KEY,
  player_id   TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  date        TEXT NOT NULL,
  title_i18n  TEXT NOT NULL,
  detail_i18n TEXT
);
CREATE INDEX idx_journey_player ON journey_events(player_id, date);

-- ── Competition ──────────────────────────────────────────────────────
CREATE TABLE tournaments (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  name_i18n     TEXT NOT NULL,
  season        TEXT,
  start_date    TEXT NOT NULL,
  end_date      TEXT NOT NULL,
  location_i18n TEXT,
  result_i18n   TEXT,
  placement     INTEGER,
  summary_i18n  TEXT,
  image         TEXT
);

CREATE TABLE tournament_teams (
  tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  team_id       TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  PRIMARY KEY (tournament_id, team_id)
);

CREATE TABLE trophies (
  id            TEXT PRIMARY KEY,
  title_i18n    TEXT NOT NULL,
  subtitle_i18n TEXT,
  year          INTEGER NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('cup','league','award','medal')),
  team_id       TEXT REFERENCES teams(id) ON DELETE SET NULL,
  tournament_id TEXT REFERENCES tournaments(id) ON DELETE SET NULL,
  sort_order    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE matches (
  id                 TEXT PRIMARY KEY,
  slug               TEXT NOT NULL UNIQUE,
  team_id            TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  tournament_id      TEXT REFERENCES tournaments(id) ON DELETE SET NULL,
  opponent_i18n      TEXT NOT NULL,
  opponent_short     TEXT,
  competition_i18n   TEXT,
  kickoff            TEXT NOT NULL,   -- ISO datetime with offset
  venue_i18n         TEXT,
  is_home            INTEGER NOT NULL DEFAULT 1,
  status             TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','live','finished','postponed')),
  score_us           INTEGER,
  score_them         INTEGER,
  potm_i18n          TEXT,
  report_i18n        TEXT,
  stats_json         TEXT,
  media_json         TEXT NOT NULL DEFAULT '[]',
  highlight          TEXT
);
CREATE INDEX idx_matches_team ON matches(team_id, kickoff);
CREATE INDEX idx_matches_kickoff ON matches(kickoff);

CREATE TABLE match_goals (
  id          TEXT PRIMARY KEY,
  match_id    TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  minute      INTEGER NOT NULL,
  side        TEXT NOT NULL CHECK (side IN ('home','away')),   -- home = Marine Mada
  player_id   TEXT REFERENCES players(id) ON DELETE SET NULL,
  scorer_i18n TEXT NOT NULL,
  assist_i18n TEXT
);
CREATE INDEX idx_match_goals_match ON match_goals(match_id);

-- ── Media ────────────────────────────────────────────────────────────
-- Seeded items point at pre-optimised static files (src = manifest slug).
-- Uploaded items live in R2 (r2_key) — MEDIA_PUBLIC or MEDIA_PRIVATE by
-- visibility — and are only served through /api/media/[id], which checks
-- the viewer's permission for private items.
CREATE TABLE media (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL CHECK (type IN ('image','video')),
  src         TEXT,
  r2_key      TEXT,
  mime        TEXT,
  bytes       INTEGER,
  title_i18n  TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('matchday','training','tournaments','behind-the-scenes')),
  visibility  TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public','private')),
  team_id     TEXT REFERENCES teams(id) ON DELETE SET NULL,
  match_id    TEXT REFERENCES matches(id) ON DELETE SET NULL,
  date        TEXT NOT NULL,
  orientation TEXT NOT NULL DEFAULT 'landscape' CHECK (orientation IN ('landscape','portrait','square')),
  uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  CHECK (src IS NOT NULL OR r2_key IS NOT NULL)
);
CREATE INDEX idx_media_visibility ON media(visibility, date);

CREATE TABLE media_players (          -- private access is granted through this link
  media_id  TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  PRIMARY KEY (media_id, player_id)
);
CREATE INDEX idx_media_players_player ON media_players(player_id);

-- ── Communication ────────────────────────────────────────────────────
CREATE TABLE notifications (
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL,
  title_i18n    TEXT NOT NULL,
  body_i18n     TEXT NOT NULL,
  href          TEXT,
  audience_type TEXT NOT NULL CHECK (audience_type IN ('all','team','player')),
  audience_id   TEXT,                 -- team_id or player_id
  created_by    TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_notifications_audience ON notifications(audience_type, audience_id);

CREATE TABLE notification_reads (
  notification_id TEXT NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (notification_id, user_id)
);

CREATE TABLE push_subscriptions (     -- Web Push endpoints (one per device / browser)
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  locale     TEXT,                    -- language of the notifications on this device
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_push_user ON push_subscriptions(user_id);

CREATE TABLE calendar_events (        -- academy-wide events / closures shown in the portal calendar
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('event','holiday')),
  title_i18n    TEXT NOT NULL,
  starts_at     TEXT NOT NULL,
  ends_at       TEXT NOT NULL,
  location_i18n TEXT,
  detail_i18n   TEXT,
  team_id       TEXT REFERENCES teams(id) ON DELETE CASCADE
);

-- ── Public content ───────────────────────────────────────────────────
CREATE TABLE news (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  title_i18n    TEXT NOT NULL,
  excerpt_i18n  TEXT NOT NULL,
  category      TEXT NOT NULL,
  body_i18n     TEXT NOT NULL,        -- [{type:'p'|'h2'|'quote', text}]
  image         TEXT,
  author_i18n   TEXT,
  read_minutes  INTEGER NOT NULL DEFAULT 2,
  featured      INTEGER NOT NULL DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  published_at  TEXT NOT NULL
);
CREATE INDEX idx_news_published ON news(status, published_at);

CREATE TABLE registration_applications (   -- player sign-ups waiting for the academy's approval
  id              TEXT PRIMARY KEY,
  status          TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','accepted','declined')),
  phone           TEXT NOT NULL,      -- the player's sign-in phone (normalised)
  password_hash   TEXT,               -- chosen at sign-up; moved to users on approval, then cleared
  player_id       TEXT REFERENCES players(id) ON DELETE SET NULL,   -- set on approval
  parent_name     TEXT NOT NULL,
  parent_email    TEXT,
  parent_phone    TEXT NOT NULL,
  relationship    TEXT,
  child_first     TEXT NOT NULL,
  child_last      TEXT NOT NULL,
  child_dob       TEXT NOT NULL,
  position        TEXT,
  experience      TEXT,
  club            TEXT,
  medical         TEXT,
  program_id      TEXT REFERENCES programs(id) ON DELETE SET NULL,
  preferred_slot  TEXT,
  photo_consent   INTEGER NOT NULL DEFAULT 0,
  notes           TEXT,
  locale          TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_applications_status ON registration_applications(status, created_at);
CREATE INDEX idx_applications_phone ON registration_applications(phone);

-- ── Finance (admin only; bookkeeping — no online payment) ───────────
CREATE TABLE payments (               -- subscription payments received
  id          TEXT PRIMARY KEY,
  player_id   TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  month       TEXT NOT NULL,          -- billing month YYYY-MM
  amount      INTEGER NOT NULL CHECK (amount > 0),
  paid_on     TEXT NOT NULL,          -- YYYY-MM-DD
  method      TEXT NOT NULL CHECK (method IN ('cash','instapay','wallet','bank')),
  note        TEXT,
  recorded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_payments_month ON payments(month);
CREATE INDEX idx_payments_player ON payments(player_id, month);

CREATE TABLE expenses (
  id          TEXT PRIMARY KEY,
  date        TEXT NOT NULL,          -- YYYY-MM-DD
  category    TEXT NOT NULL CHECK (category IN ('salaries','pitch','equipment','transport','tournaments','marketing','utilities','other')),
  amount      INTEGER NOT NULL CHECK (amount > 0),
  description TEXT,
  recorded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_expenses_date ON expenses(date);

CREATE TABLE leads (                  -- the quick "get in touch" form (before any account)
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  birth_year  INTEGER,
  phone       TEXT NOT NULL,
  note        TEXT,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','registered','closed')),
  locale      TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_leads_status ON leads(status, created_at);

CREATE TABLE site_settings (          -- small key/value settings edited in Admin → Site settings
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE contact_messages (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  phone      TEXT,
  topic      TEXT,
  message    TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','handled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ── Audit trail for every staff write ────────────────────────────────
CREATE TABLE audit_log (
  id         TEXT PRIMARY KEY,
  user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT,
  diff_json  TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_audit_entity ON audit_log(entity, entity_id);
