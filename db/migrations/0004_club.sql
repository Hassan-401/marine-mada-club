-- Round 6: profile photos, club departments (members page), age categories, other activities.

-- Profile photo of any account (R2 private bucket; served to signed-in members by /api/files).
ALTER TABLE users ADD COLUMN avatar_key TEXT;

-- Category name of each birth-year group (البراعم · الأشبال · …), shown on the home page.
ALTER TABLE programs ADD COLUMN category_i18n TEXT;

-- Club departments for the members page; people are the `staff` rows.
CREATE TABLE departments (
  id         TEXT PRIMARY KEY,
  name_i18n  TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE staff ADD COLUMN department_id TEXT REFERENCES departments(id) ON DELETE SET NULL;
CREATE INDEX idx_staff_department ON staff(department_id);

-- Other activities (swimming, boxing, …): managed by the owner, booked by members.
CREATE TABLE activities (
  id            TEXT PRIMARY KEY,
  name_i18n     TEXT NOT NULL,
  schedule_i18n TEXT NOT NULL,          -- free text: days and times
  image_key     TEXT,                   -- R2 private bucket
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE activity_bookings (
  id          TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','closed')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (activity_id, user_id)
);
CREATE INDEX idx_activity_bookings_status ON activity_bookings(status);
