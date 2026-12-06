import "server-only";
import { cache } from "react";
import { all } from "@/server/db";

/**
 * Site settings the club edits itself (Admin → Site settings): the intro video
 * shown under the hero and the club's address / map location. Public read.
 */
export type SiteSettings = {
  /** media id of an uploaded/public video, or "" for the built-in placeholder */
  introVideo: string;
  addressAr: string;
  addressEn: string;
  /** what Google Maps should search for: an address, place name or "lat,lng" */
  mapQuery: string;
};

const DEFAULTS: SiteSettings = { introVideo: "", addressAr: "", addressEn: "", mapQuery: "" };
const KEYS: Record<keyof SiteSettings, string> = { introVideo: "intro_video", addressAr: "address_ar", addressEn: "address_en", mapQuery: "map_query" };

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const rows = await all<{ key: string; value: string | null }>("SELECT key, value FROM site_settings");
  const byKey = new Map(rows.map((r) => [r.key, r.value ?? ""]));
  return Object.fromEntries(Object.entries(KEYS).map(([k, dbKey]) => [k, byKey.get(dbKey) ?? DEFAULTS[k as keyof SiteSettings]])) as SiteSettings;
});

export const SETTING_KEYS = KEYS;

/** The club's location for the current language, or null until it has been set. */
export async function clubLocation(locale: "ar" | "en") {
  const s = await getSiteSettings();
  const address = (locale === "ar" ? s.addressAr || s.addressEn : s.addressEn || s.addressAr).trim();
  const query = s.mapQuery.trim() || address;
  return query ? { address, query } : null;
}
