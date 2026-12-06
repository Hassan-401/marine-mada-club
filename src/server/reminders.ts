/**
 * Training reminders — run by the Worker's cron trigger (worker.ts, every 10 min).
 * Each scheduled session gets ONE push reminder to the players of its team, sent
 * as soon as the session is 5 hours (or less) away. Session times are Cairo
 * wall-clock times. The same reminder is also added to the Player Portal's
 * notifications. `reminded_at` is claimed atomically, so overlapping runs never
 * double-send; editing a session's time re-arms its reminder.
 *
 * No Next.js imports: this runs outside the Next request context.
 */
import { pushToUsers, type Vapid } from "./push";

export const REMIND_BEFORE_MS = 5 * 3600_000;
const TZ = "Africa/Cairo";

/** Minutes Cairo is ahead of UTC at instant `d` (handles summer time). */
function cairoOffset(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - d.getTime()) / 60000);
}

/** UTC ms of a Cairo date ("2026-10-16") + time ("18:00"). */
export function cairoInstant(date: string, time: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let t = wall - cairoOffset(new Date(wall)) * 60000;
  const again = cairoOffset(new Date(t));
  if (wall - again * 60000 !== t) t = wall - again * 60000;
  return t;
}

const TYPES_AR: Record<string, string> = { Technical: "فني", Tactical: "تكتيكي", Fitness: "لياقة", Finishing: "إنهاء الهجمة", Goalkeeping: "حراسة مرمى", "Match Prep": "تحضير للمباراة", Recovery: "استشفاء" };

function clock(hhmm: string, l: "ar" | "en") {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = l === "ar" ? (h >= 12 ? "م" : "ص") : h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

function pick(json: unknown, l: "ar" | "en") {
  try {
    const o = JSON.parse(String(json ?? "{}")) as Record<string, string>;
    return o[l] || o[l === "ar" ? "en" : "ar"] || "";
  } catch {
    return "";
  }
}

type Row = { id: string; team_id: string; date: string; start_time: string; type: string; location_i18n: string };

export function reminderText(s: Row, l: "ar" | "en") {
  const where = pick(s.location_i18n, l);
  return l === "ar"
    ? { title: "تذكير: عندك تمرين اليوم", body: `تمرين ${TYPES_AR[s.type] ?? s.type} الساعة ${clock(s.start_time, "ar")}${where ? ` — ${where}` : ""}. جهّز أدواتك ولا تتأخر.` }
    : { title: "Training reminder", body: `${s.type} session today at ${clock(s.start_time, "en")}${where ? ` — ${where}` : ""}. Pack your kit and be on time.` };
}

export async function sendTrainingReminders(db: D1Database, vapid: Vapid | null, now = Date.now()) {
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const { results } = await db
    .prepare("SELECT id, team_id, date, start_time, type, location_i18n FROM training_sessions WHERE status = 'scheduled' AND reminded_at IS NULL AND date BETWEEN ? AND ?")
    .bind(day(now - 86_400_000), day(now + 86_400_000))
    .all<Row>();
  const due = results.filter((s) => {
    const start = cairoInstant(s.date, s.start_time);
    return start > now && start - now <= REMIND_BEFORE_MS;
  });

  let sessions = 0;
  let sent = 0;
  for (const s of due) {
    // claim the session so a concurrent run can't send it twice
    const claim = await db.prepare("UPDATE training_sessions SET reminded_at = ? WHERE id = ? AND reminded_at IS NULL").bind(new Date(now).toISOString(), s.id).run();
    if (claim.meta.changes !== 1) continue;
    sessions++;
    const ar = reminderText(s, "ar");
    const en = reminderText(s, "en");
    await db
      .prepare("INSERT INTO notifications (id, kind, title_i18n, body_i18n, href, audience_type, audience_id) VALUES (?, 'training', ?, ?, '/portal/schedule', 'team', ?)")
      .bind(`nt_rem_${s.id}_${now.toString(36)}`, JSON.stringify({ ar: ar.title, en: en.title }), JSON.stringify({ ar: ar.body, en: en.body }), s.team_id)
      .run();
    const { results: players } = await db
      .prepare("SELECT user_id FROM players WHERE team_id = ? AND user_id IS NOT NULL AND status != 'inactive'")
      .bind(s.team_id)
      .all<{ user_id: string }>();
    const res = await pushToUsers(
      db,
      vapid,
      players.map((p) => p.user_id),
      (l) => ({ ...(l === "ar" ? ar : en), url: l === "ar" ? "/portal/schedule" : "/en/portal/schedule", tag: `training-${s.id}`, lang: l, dir: l === "ar" ? "rtl" : "ltr" }),
    );
    sent += res.sent;
  }
  return { checked: results.length, sessions, sent };
}
