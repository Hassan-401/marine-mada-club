import type { Metadata } from "next";
import type { Match, NewsArticle, Program } from "@/types/domain";
import { localePath, locales, type Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionaries";
import { site } from "./site";

/** hreflang alternates for an app path: Arabic at the root, English under /en. */
export function alternates(path: string, locale: Locale): Metadata["alternates"] {
  return {
    canonical: localePath(locale, path),
    languages: { ...Object.fromEntries(locales.map((l) => [l, localePath(l, path)])), "x-default": localePath("ar", path) },
  };
}

export function pageMeta({ title, description, path, image, locale }: { title: string; description: string; path: string; image?: string; locale: Locale }): Metadata {
  const img = image ? `/media/img/${image}-1600.webp` : "/media/video/hero-poster.jpg";
  return {
    title,
    description,
    alternates: alternates(path, locale),
    openGraph: { title: `${title} · ${dictionaries[locale].brand.name}`, description, url: localePath(locale, path), images: [{ url: img }] },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function organizationLd(locale: Locale) {
  const b = dictionaries[locale].brand;
  return {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    name: b.fullName,
    alternateName: dictionaries[locale === "ar" ? "en" : "ar"].brand.fullName,
    sport: "Soccer",
    url: site.url,
    logo: `${site.url}/icon.svg`,
    email: site.contact.email,
    telephone: site.contact.phone,
    inLanguage: locale,
    address: {
      "@type": "PostalAddress",
      addressLocality: b.city,
      addressRegion: site.address.region,
      addressCountry: site.address.countryCode,
    },
    sameAs: site.social.map((s) => s.href),
  };
}

export function articleLd(a: NewsArticle, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: a.title,
    description: a.excerpt,
    datePublished: a.date,
    inLanguage: locale,
    author: { "@type": "Organization", name: a.author },
    publisher: { "@type": "Organization", name: dictionaries[locale].brand.fullName },
    image: [`${site.url}/media/img/${a.image}-1600.webp`],
    mainEntityOfPage: `${site.url}${localePath(locale, `/news/${a.slug}`)}`,
  };
}

export function eventLd(m: Match, teamName: string, locale: Locale) {
  const name = dictionaries[locale].brand.name;
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${name} ${teamName} — ${m.opponent}`,
    startDate: m.date,
    location: { "@type": "Place", name: m.venue },
    competitor: [
      { "@type": "SportsTeam", name: `${name} ${teamName}` },
      { "@type": "SportsTeam", name: m.opponent },
    ],
    eventStatus: "https://schema.org/EventScheduled",
  };
}

export function courseLd(p: Program, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `${p.name} (${p.ages})`,
    description: p.summary,
    inLanguage: locale,
    provider: { "@type": "SportsOrganization", name: dictionaries[locale].brand.fullName, sameAs: site.url },
    offers: { "@type": "Offer", price: p.monthlyFee, priceCurrency: p.currency, category: "Monthly" },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${site.url}${localePath(locale, it.path)}` })),
  };
}
