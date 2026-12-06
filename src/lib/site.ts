/**
 * Single source of truth for brand constants and contact details.
 * Human-readable copy (name, tagline, address lines, hours) lives in the
 * dictionaries (`brand.*`) so it exists in both Arabic and English.
 */
export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://marinemadasc.com",
  contact: {
    phone: "+20 110 632 9032",
    phoneHref: "tel:+201106329032",
    email: "marinemadaclub@gmail.com",
    whatsapp: "https://wa.me/201028553777",
    whatsappLabel: "+20 102 855 3777",
  },
  // The street address and map location are set by the club in Admin → Site settings.
  address: {
    city: "Alexandria",
    region: "Alexandria Governorate",
    countryCode: "EG",
  },
  social: [{ label: "Facebook", href: "https://www.facebook.com/marinemadasc" }],
} as const;

export type NavKey = "home" | "about" | "programs" | "teams" | "matches" | "gallery" | "news" | "contact" | "coaches" | "tournaments" | "members" | "activities";

export const mainNav: { key: NavKey; href: string }[] = [
  { key: "home", href: "/" },
  { key: "about", href: "/about" },
  { key: "programs", href: "/programs" },
  { key: "teams", href: "/teams" },
  { key: "members", href: "/members" },
  { key: "activities", href: "/activities" },
  { key: "matches", href: "/matches" },
  { key: "gallery", href: "/gallery" },
  { key: "news", href: "/news" },
];

export const secondaryNav: { key: NavKey; href: string }[] = [
  { key: "coaches", href: "/coaches" },
  { key: "tournaments", href: "/tournaments" },
  { key: "contact", href: "/contact" },
];
