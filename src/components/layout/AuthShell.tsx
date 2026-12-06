import Link from "@/i18n/Link";
import { Crest } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { getDict } from "@/i18n/server";

/**
 * Frame for the public account pages (sign-up, staff registration): a calm
 * dark-maroon panel with the crest beside the form on desktop, the form alone on
 * phones. No site navigation — the site itself is for members.
 */
export async function AuthShell({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead: string; children: React.ReactNode }) {
  const t = await getDict();
  return (
    <main className="grid min-h-svh lg:grid-cols-[0.9fr_1.1fr]">
      <div className="theme-dark relative hidden overflow-hidden bg-paper-950 lg:flex lg:flex-col lg:items-center lg:justify-center">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_45%,rgba(122,21,39,0.6),transparent_72%)]" />
        <Crest className="relative h-64 drop-shadow-[0_30px_60px_rgba(0,0,0,0.55)] xl:h-80" sizes="260px" title={t.brand.name} />
        <p className="relative mt-8 text-2xl font-bold text-fg">{t.brand.name}</p>
        <p className="relative mt-2 text-sm text-fg-dim">{t.brand.tagline}</p>
      </div>

      <div className="flex flex-col px-[var(--gutter)] py-6 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Link href="/welcome" className="inline-flex items-center gap-2.5">
            <Crest className="h-14" title={t.brand.name} />
            <span className="text-base font-bold">{t.brand.name}</span>
          </Link>
          <LanguageSwitch />
        </div>
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-10">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="mb-8 mt-3 text-fg-dim">{lead}</p>
          {children}
        </div>
        <p className="flex items-center justify-center gap-2 text-center text-xs font-medium text-faint">
          <Icon name="lock" size={12} /> {t.portal.login.privateFoot}
        </p>
      </div>
    </main>
  );
}
