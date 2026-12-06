-- Round 6 starting data (run once after migration 0004; safe to re-run).
-- Category names, the members-page departments, and the people in each
-- (taken from the existing accounts; the owner edits all of it in Admin).

UPDATE programs SET category_i18n = CASE slug
  WHEN 'born-2019-2021' THEN '{"ar":"البراعم","en":"Buds"}'
  WHEN 'born-2016-2018' THEN '{"ar":"الأشبال","en":"Cubs"}'
  WHEN 'born-2013-2015' THEN '{"ar":"التطور","en":"Development"}'
  WHEN 'born-2010-2012' THEN '{"ar":"الناشئين","en":"Juniors"}'
  WHEN 'born-2007-2009' THEN '{"ar":"النخبة","en":"Elite"}'
  ELSE category_i18n END;

INSERT OR IGNORE INTO departments (id, name_i18n, sort_order) VALUES
  ('dp_board',     '{"ar":"مجلس الإدارة","en":"Board of directors"}', 1),
  ('dp_technical', '{"ar":"الجهاز الفني","en":"Technical staff"}', 2),
  ('dp_medical',   '{"ar":"الجهاز الطبي والتأهيلي","en":"Medical & rehabilitation"}', 3),
  ('dp_admin',     '{"ar":"الجهاز الإداري","en":"Administration"}', 4),
  ('dp_media',     '{"ar":"الإعلام","en":"Media"}', 5);

-- the club president
INSERT INTO staff (id, name_i18n, title_i18n, phone, department_id, sort_order)
SELECT 'sf_' || lower(hex(randomblob(6))), '{"ar":"أ. أحمد جاد","en":"Ahmed Gad"}', '{"ar":"رئيس النادي","en":"Club president"}', u.phone, 'dp_board', 1
FROM users u WHERE u.role = 'admin' AND u.admin_level = 'owner'
  AND NOT EXISTS (SELECT 1 FROM staff s WHERE s.phone = u.phone);

-- coaches, the sports supervisor and the analyst → technical; the medical officer and the rehab lead → medical
INSERT INTO staff (id, name_i18n, title_i18n, phone, department_id, sort_order)
SELECT 'sf_' || lower(hex(randomblob(6))), u.name_i18n, c.title_i18n, u.phone,
       CASE WHEN u.phone IN ('01006247973', '01027553190') THEN 'dp_medical' ELSE 'dp_technical' END,
       c.sort_order + 1
FROM coaches c JOIN users u ON u.id = c.user_id
WHERE NOT EXISTS (SELECT 1 FROM staff s WHERE s.phone = u.phone);

-- the existing administrative staff rows
UPDATE staff SET department_id = 'dp_admin', sort_order = 1 WHERE phone = '01069689422' AND department_id IS NULL;
UPDATE staff SET department_id = 'dp_admin', sort_order = 2 WHERE phone = '01129234996' AND department_id IS NULL;
UPDATE staff SET department_id = 'dp_admin', sort_order = 3 WHERE phone = '01106329032' AND department_id IS NULL;
UPDATE staff SET department_id = 'dp_media', sort_order = 1 WHERE phone = '01005633660' AND department_id IS NULL;
UPDATE staff SET department_id = 'dp_media', sort_order = 2 WHERE phone = '01113335675' AND department_id IS NULL;
