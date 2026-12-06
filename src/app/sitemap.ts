import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { localePath, locales } from "@/i18n/config";

/** The site is for members; the front door is the only public page. */
export default function sitemap(): MetadataRoute.Sitemap {
  return locales.map((l) => ({
    url: `${site.url}${localePath(l, "/welcome")}`,
    priority: 1,
    changeFrequency: "monthly",
    lastModified: new Date(),
    alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${site.url}${localePath(x, "/welcome")}`])) },
  }));
}
