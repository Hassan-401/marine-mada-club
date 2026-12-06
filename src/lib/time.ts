import { intlLocale, tf, type Locale } from "@/i18n/config";
import { timeStrings } from "@/i18n/dictionaries/time";

/**
 * "Now" for the application. While running on demo data the clock is pinned
 * to the seed's reference moment so relative labels ("Tomorrow", "Next match")
 * always line up with the dataset. Phase 2 (live D1 data) flips this to real time.
 *
 * Every formatter takes the locale explicitly — the same helpers run on the
 * server and in client components.
 */
export const DEMO_NOW = "2026-10-02T17:30:00";
// The demo dataset was built around a fixed date; real data uses the real clock (set NEXT_PUBLIC_DEMO_CLOCK=1 for the demo).
export const USE_DEMO_CLOCK = process.env.NEXT_PUBLIC_DEMO_CLOCK === "1";

export function now(): Date {
  return USE_DEMO_CLOCK ? new Date(DEMO_NOW) : new Date();
}

export function today(): string {
  const d = now();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const dayMs = 86_400_000;
const atNoon = (iso: string) => new Date(iso.slice(0, 10) + "T12:00:00").getTime();

export function daysFromToday(iso: string) {
  return Math.round((atNoon(iso) - atNoon(today())) / dayMs);
}

export function relativeDay(iso: string, l: Locale) {
  const t = timeStrings[l];
  const d = daysFromToday(iso);
  if (d === 0) return t.today;
  if (d === 1) return t.tomorrow;
  if (d === -1) return t.yesterday;
  if (d > 1 && d < 7) return fmt(iso, { weekday: "long" }, l);
  return fmt(iso, { weekday: "short", day: "numeric", month: "short" }, l);
}

export function fmt(iso: string, opts: Intl.DateTimeFormatOptions, l: Locale) {
  const d = iso.length <= 10 ? new Date(iso + "T12:00:00") : new Date(iso);
  return new Intl.DateTimeFormat(intlLocale(l), opts).format(d);
}

export const fmtDate = (iso: string, l: Locale) => fmt(iso, { day: "numeric", month: "short", year: "numeric" }, l);
export const fmtLong = (iso: string, l: Locale) => fmt(iso, { weekday: "long", day: "numeric", month: "long" }, l);
export const fmtMonth = (iso: string, l: Locale, month: "long" | "short" = "long") => fmt(iso, { month }, l);

/** "18:00" → "6:00 PM" / "6:00 م" */
export function fmtTime(hhmm: string, l: Locale) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = timeStrings[l];
  const suffix = h >= 12 ? t.pm : t.am;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function timeOfIso(iso: string, l: Locale) {
  return fmtTime(iso.slice(11, 16), l);
}

export function greeting(l: Locale, d = now()) {
  const t = timeStrings[l];
  const h = d.getHours();
  if (h < 12) return t.goodMorning;
  if (h < 17) return t.goodAfternoon;
  return t.goodEvening;
}

export function ageOn(dob: string, at = today()) {
  const [y, m, d] = dob.split("-").map(Number);
  const [ty, tm, td] = at.split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

export function timeAgo(iso: string, l: Locale) {
  const t = timeStrings[l];
  const diff = (now().getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return t.justNow;
  if (diff < 3600) return tf(t.mAgo, { n: Math.floor(diff / 60) });
  if (diff < 86400) return tf(t.hAgo, { n: Math.floor(diff / 3600) });
  if (diff < 86400 * 7) return tf(t.dAgo, { n: Math.floor(diff / 86400) });
  return fmtDate(iso, l);
}

/** Localised number with Latin digits. */
export const fmtNum = (n: number, l: Locale) => n.toLocaleString(intlLocale(l));

export function addDays(date: string, days: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
