import type { Metadata, Viewport } from "next";
import { Alexandria, Archivo, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import Script from "next/script";
import { site } from "@/lib/site";
import { introDecideScript } from "@/components/public/home/intro-script";
import { dirOf, locales } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
import { ScrollLockGuard } from "@/components/layout/ScrollLockGuard";
import "../globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const alexandria = Alexandria({ subsets: ["arabic", "latin"], variable: "--font-alexandria", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", weight: ["400", "500"] });
const instrument = Instrument_Serif({ subsets: ["latin"], variable: "--font-instrument", display: "swap", weight: "400", style: ["italic"] });

// Pages read live data from D1, so they render per request (D1 reads are a few ms).
export const dynamic = "force-dynamic";
export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  const title = `${t.brand.fullName} — ${t.brand.tagline}`;
  return {
    metadataBase: new URL(site.url),
    title: { default: title, template: `%s · ${t.brand.name}` },
    description: t.brand.description,
    applicationName: t.brand.fullName,
    keywords: t.brand.keywords.split(","),
    openGraph: {
      type: "website",
      siteName: t.brand.fullName,
      locale: locale === "ar" ? "ar_EG" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_EG",
      url: site.url,
      title,
      description: t.brand.description,
      images: [{ url: "/media/video/hero-poster.jpg", width: 1280, height: 720, alt: t.brand.ogAlt }],
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: t.brand.name, statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#ececee",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getI18n();
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${archivo.variable} ${alexandria.variable} ${jetbrains.variable} ${instrument.variable}`}
      suppressHydrationWarning
    >
      <body>
        {/* Decides before first paint whether the home intro film plays */}
        <Script id="intro-decide" strategy="beforeInteractive">
          {introDecideScript}
        </Script>
        <I18nProvider locale={locale} dict={t}>
          {children}
        </I18nProvider>
        <ScrollLockGuard />
      </body>
    </html>
  );
}
