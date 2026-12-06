import type { Locale } from "@/i18n/config";

/**
 * Bilingual column values (`*_i18n` columns hold {"en": …, "ar": …}).
 * Reading falls back to the other language, so content entered in only one
 * language still shows everywhere until it's translated.
 */

export type I18n<T = string> = Partial<Record<Locale, T>>;

export function parseI18n<T = string>(raw: unknown): I18n<T> {
  if (raw === null || raw === undefined || raw === "") return {};
  if (typeof raw !== "string") return raw as I18n<T>;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? v : ({ en: v } as I18n<T>);
  } catch {
    return { en: raw as T }; // tolerate plain text written outside the app
  }
}

export function pick<T = string>(raw: unknown, locale: Locale): T | undefined {
  const v = parseI18n<T>(raw);
  const other: Locale = locale === "ar" ? "en" : "ar";
  return v[locale] ?? v[other];
}

/** Picker bound to one locale; `req` returns "" instead of undefined. */
export function picker(locale: Locale) {
  const opt = <T = string>(raw: unknown) => pick<T>(raw, locale);
  const req = (raw: unknown) => pick<string>(raw, locale) ?? "";
  const list = <T = string>(raw: unknown) => pick<T[]>(raw, locale) ?? [];
  return { opt, req, list };
}

/** Write one language of a bilingual value, keeping the other. */
export function setI18n<T>(raw: unknown, locale: Locale, value: T | null | undefined) {
  const v = parseI18n<T>(raw);
  if (value === null || value === undefined || value === "") delete v[locale];
  else v[locale] = value;
  return JSON.stringify(v);
}

export const parseJson = <T>(raw: unknown, fallback: T): T => {
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};
