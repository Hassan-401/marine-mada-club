/** Deterministic helpers so demo data is identical on every render/server. */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Opaque, non-sequential public id: oid("pl", "ahmed-mohamed") → "pl_Kx7mQ2aV9t" */
export function oid(prefix: string, seed: string) {
  const rnd = mulberry32(hash(prefix + ":" + seed));
  let s = "";
  for (let i = 0; i < 10; i++) s += ALPHABET[Math.floor(rnd() * ALPHABET.length)];
  return `${prefix}_${s}`;
}

export const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(date: string, days: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

export function eachDay(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const weekday = (date: string) => WEEKDAYS[new Date(date + "T12:00:00").getDay()];

export const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));
