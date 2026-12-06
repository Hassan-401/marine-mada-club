import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "@/i18n/Link";
import { Crest } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { LoginForm } from "@/components/portal/LoginForm";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { isDemoMode, readSession } from "@/services/auth";
import { localePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.portal.login.metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ locale, t }, session, demo, { next }] = await Promise.all([getI18n(), readSession(), isDemoMode(), searchParams]);
  if (session) redirect(localePath(locale, session.user.role === "player" ? "/portal" : "/admin"));
  const L = t.portal.login;

  return (
    <main className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <div className="theme-dark relative hidden overflow-hidden bg-paper-950 lg:block">
        <video className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline poster="/media/video/hero-poster.webp" aria-hidden>
          <source src="/media/video/hero-loop.webm" type="video/webm" />
          <source src="/media/video/hero-loop.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-paper-950 via-paper-950/50 to-paper-950/30" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="eyebrow !text-accent">{L.eyebrow}</p>
          <p className="mt-4 max-w-[14ch] font-display text-[clamp(3rem,5vw,5.5rem)] rtl:text-[clamp(2.4rem,3.6vw,3.8rem)]">{L.heroTitle}</p>
          <ul className="mt-8 flex flex-col gap-2 text-fg-dim">
            {L.heroList.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <Icon name="check" size={16} className="text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-col px-[var(--gutter)] py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Link href="/welcome" className="inline-flex items-center gap-2.5">
            <Crest className="h-14" title={t.brand.name} />
            <span className="text-base font-bold">{t.brand.name}</span>
          </Link>
          <LanguageSwitch />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-14">
          <p className="eyebrow">{L.welcome}</p>
          <h1 className="mt-3 font-display text-[clamp(3rem,7vw,4.5rem)] rtl:text-[clamp(2.4rem,5vw,3.4rem)]">{L.title}</h1>
          <p className="mb-10 mt-3 text-fg-dim">{L.desc}</p>
          <LoginForm next={typeof next === "string" ? next : undefined} demo={demo} />
        </div>
        <p className="flex items-center justify-center gap-2 text-center text-xs font-medium text-faint">
          <Icon name="lock" size={12} /> {L.privateFoot}
        </p>
      </div>
    </main>
  );
}
