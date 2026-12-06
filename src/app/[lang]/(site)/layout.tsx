import { SmoothScroll } from "@/components/animations/SmoothScroll";
import { SiteNav } from "@/components/layout/SiteNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { IntroSong } from "@/components/layout/IntroSong";
import { JsonLd, organizationLd } from "@/lib/seo";
import { redirect } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { localePath } from "@/i18n/config";
import { readSession } from "@/services/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [locale, session] = await Promise.all([getLocale(), readSession()]);
  // Members only: the proxy bounces visitors without a cookie; this checks the session is real.
  if (!session) redirect(localePath(locale, "/welcome"));
  return (
    <SmoothScroll>
      <JsonLd data={organizationLd(locale)} />
      <SiteNav />
      <main id="main">{children}</main>
      <SiteFooter />
      <IntroSong />
    </SmoothScroll>
  );
}
