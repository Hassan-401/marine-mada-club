import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // members-only site: only the front door is public
    rules: [{ userAgent: "*", allow: ["/welcome", "/en/welcome"], disallow: "/" }],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
