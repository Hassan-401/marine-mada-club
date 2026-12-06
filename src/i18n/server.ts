import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";
import { dictionaries } from "./dictionaries";

/**
 * Locale of the current request, read from the root [lang] segment from any
 * server component or service (no prop drilling). Not available in Server
 * Actions — those receive the locale explicitly.
 */
export async function getLocale(): Promise<Locale> {
  const l = await lang();
  if (!isLocale(l)) notFound();
  return l;
}

export async function getDict(l?: Locale) {
  return dictionaries[l ?? (await getLocale())];
}

/** Locale + dictionary in one call — the common case in server components. */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
