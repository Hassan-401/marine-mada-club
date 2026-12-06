import Link from "@/i18n/Link";
import { site, mainNav } from "@/lib/site";
import { getI18n } from "@/i18n/server";
import { Crest } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";

/** Compact footer: identity, quick links, contact, legal line. */
export async function SiteFooter() {
  const { t } = await getI18n();
  return (
    <footer className="theme-maroon bg-paper-950 text-sm">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-[var(--gutter)] py-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <Crest className="h-10" />
            <span className="leading-tight">
              <span className="block font-semibold">{t.brand.fullName}</span>
              <span className="block text-xs text-mute">
                {t.brand.city} · {t.brand.country}
              </span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-fg-dim">{t.footer.blurb}</p>
        </div>

        <nav aria-label={t.footer.links}>
          <p className="mb-3 text-xs font-semibold text-mute">{t.footer.links}</p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
            {mainNav.slice(1).map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-fg-dim transition-colors hover:text-fg">
                  {t.nav[l.key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <address className="not-italic">
          <p className="mb-3 text-xs font-semibold text-mute">{t.footer.contact}</p>
          <ul className="flex flex-col gap-2 text-fg-dim">
            <li className="flex items-center gap-2">
              <Icon name="phone" size={14} className="shrink-0 text-accent" />
              <a href={site.contact.phoneHref} className="hover:text-fg" dir="ltr">
                {site.contact.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Icon name="mail" size={14} className="shrink-0 text-accent" />
              <a href={`mailto:${site.contact.email}`} className="hover:text-fg">
                {site.contact.email}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Icon name="lock" size={14} className="shrink-0 text-accent" />
              <Link href="/portal/login" className="hover:text-fg">
                {t.common.parentLogin}
              </Link>
            </li>
          </ul>
        </address>
      </div>

      <div className="border-t border-fg/[0.12]">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-[var(--gutter)] py-4 text-xs text-mute sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {t.brand.fullName}. {t.footer.rights}
          </p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {site.social.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
                  {s.label}
                </a>
              </li>
            ))}
            <li>
              <a href="/sitemap.xml" className="hover:text-fg">
                {t.footer.sitemap}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
