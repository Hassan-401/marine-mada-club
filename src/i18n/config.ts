/**
 * Locale configuration. Arabic is the default and lives at the root ("/about");
 * English lives under "/en" ("/en/about"). proxy.ts rewrites unprefixed URLs to
 * the internal "/ar/..." route so both languages share one route tree (app/[lang]).
 */
export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";

export const isLocale = (v: string | undefined): v is Locale => !!v && (locales as readonly string[]).includes(v);
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
/** Intl locale. Arabic keeps Latin digits — scores, times and kit numbers read cleaner. */
export const intlLocale = (l: Locale) => (l === "ar" ? "ar-EG-u-nu-latn" : "en-GB");
export const otherLocale = (l: Locale): Locale => (l === "ar" ? "en" : "ar");

const EXTERNAL = /^(https?:|mailto:|tel:|#|\/\/)/;

/** Public URL of an app path in a locale. */
export function localePath(l: Locale, path: string) {
  if (EXTERNAL.test(path) || path.startsWith("/media/") || path.startsWith("/sitemap")) return path;
  const p = path.startsWith("/") ? path : `/${path}`;
  if (l === defaultLocale) return p;
  return p === "/" ? `/${l}` : `/${l}${p}`;
}

/** Splits a public pathname into its locale and the locale-less app path. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const seg = pathname.split("/")[1];
  if (isLocale(seg) && seg !== defaultLocale) return { locale: seg, path: pathname.slice(seg.length + 1) || "/" };
  if (seg === defaultLocale) return { locale: defaultLocale, path: pathname.slice(seg.length + 1) || "/" };
  return { locale: defaultLocale, path: pathname || "/" };
}

/** Replace "{name}" placeholders. Dictionaries stay plain strings so they can cross to the client. */
export function tf(str: string, vars: Record<string, string | number>) {
  return str.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
