import "server-only";
import { headers } from "next/headers";
import { defaultLocale, splitLocale, type Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/server";

/**
 * Locale of the current request. Pages read it from the [lang] root param;
 * server actions and route handlers (where root params don't exist) take it
 * from the page that made the request (same-origin Referer), so a staff
 * member editing in English writes the English version of a text.
 */
export async function currentLocale(): Promise<Locale> {
  try {
    return await getLocale();
  } catch {
    try {
      const ref = (await headers()).get("referer");
      if (ref) return splitLocale(new URL(ref).pathname).locale;
    } catch {
      /* no request context (build time) */
    }
    return defaultLocale;
  }
}
