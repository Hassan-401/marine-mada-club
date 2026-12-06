-- Media staff: an admin account limited to Media and News (admin_level stays 'office').
ALTER TABLE users ADD COLUMN admin_scope TEXT CHECK (admin_scope IS NULL OR admin_scope = 'media');

-- Staff self-registration from a link was removed: the owner creates staff accounts with a password.
DROP TABLE IF EXISTS staff_signups;
