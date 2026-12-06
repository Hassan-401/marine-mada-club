import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "@/i18n/Link";
import { Crest } from "@/components/ui/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { JoinButton, QuickJoin } from "@/components/forms/QuickJoin";
import { IntroSong } from "@/components/layout/IntroSong";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { readSession } from "@/services/auth";
import { localePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { site } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.gate.metaTitle,
    description: t.brand.description,
    alternates: { canonical: localePath(locale, "/welcome"), languages: { ar: "/welcome", en: "/en/welcome" } },
  };
}

/**
 * The front door. The club's site is for members: visitors can reserve a place,
 * sign in, or create their account (once the club has confirmed their booking).
 */
export default async function WelcomePage() {
  const [{ locale, t }, session] = await Promise.all([getI18n(), readSession()]);
  if (session) redirect(localePath(locale, "/"));
  const G = t.gate;
  const secondary: { href: string; icon: IconName; title: string; hint: string }[] = [
    { href: "/portal/login", icon: "lock", title: G.signIn, hint: G.signInHint },
    { href: "/signup", icon: "user", title: G.signUp, hint: G.signUpHint },
  ];

  return (
    <main className="theme-dark relative flex min-h-svh flex-col overflow-hidden bg-paper-950 text-fg">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_30%,rgba(122,21,39,0.7),transparent_72%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />

      <header className="relative mx-auto flex w-full max-w-[1100px] items-center justify-end px-[var(--gutter)] pt-5">
        <LanguageSwitch />
      </header>

      <div className="relative mx-auto flex w-full max-w-[1100px] flex-1 flex-col items-center justify-center px-[var(--gutter)] py-10 text-center">
        <Crest className="h-40 drop-shadow-[0_30px_60px_rgba(0,0,0,0.55)] sm:h-52" sizes="200px" title={t.brand.name} />
        <p className="eyebrow mt-8 !text-accent">{G.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">{G.title}</h1>
        <p className="mt-4 max-w-[52ch] text-fg-dim sm:text-lg">{G.lead}</p>

        <div className="mt-10 grid w-full max-w-3xl gap-3 sm:grid-cols-3">
          <div className="card flex flex-col items-start gap-3 border-accent/40 bg-accent/10 p-5 text-start sm:p-6">
            <Icon name="flag" size={22} className="text-accent" />
            <p className="text-sm text-fg-dim">{G.reserveHint}</p>
            <JoinButton className="mt-auto w-full">{G.reserve}</JoinButton>
          </div>
          {secondary.map((c) => (
            <Link key={c.href} href={c.href} className="card group flex flex-col items-start gap-3 p-5 text-start transition-colors hover:border-fg/30 sm:p-6">
              <Icon name={c.icon} size={22} className="text-accent" />
              <p className="text-sm text-fg-dim">{c.hint}</p>
              <span className="mt-auto inline-flex w-full items-center justify-between border-t border-fg/10 pt-3 font-semibold">
                {c.title}
                <Icon name="arrow" size={16} className="transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </span>
            </Link>
          ))}
        </div>

        <section className="mt-12 w-full max-w-3xl" aria-labelledby="steps">
          <h2 id="steps" className="eyebrow">
            {G.stepsTitle}
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {G.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-start text-sm text-fg-dim">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-accent/50 font-mono text-xs text-accent">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <footer className="relative mx-auto flex w-full max-w-[1100px] flex-wrap items-center justify-center gap-x-6 gap-y-2 px-[var(--gutter)] pb-6 text-xs text-mute">
        <a href={site.contact.phoneHref} dir="ltr" className="hover:text-fg">
          {site.contact.phone}
        </a>
        <a href={`mailto:${site.contact.email}`} className="hover:text-fg">
          {site.contact.email}
        </a>
        <span>
          © {new Date().getFullYear()} {t.brand.name}
        </span>
      </footer>

      <QuickJoin floating={false} />
      {/* a short clip of its own — not the club song that plays inside the site */}
      <IntroSong src="/media/audio/welcome-song.mp3" />
    </main>
  );
}
