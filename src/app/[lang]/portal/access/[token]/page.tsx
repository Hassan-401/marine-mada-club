import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { Crest } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { AccessForm } from "@/components/portal/AccessForm";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { LinkButton } from "@/components/ui/Button";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { peekAuthLink } from "@/server/invites";
import { formatPhone } from "@/lib/phone";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.portal.access.metaTitle, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

/** Invite / password-reset landing page. The token in the URL is checked, not consumed, until the form is submitted. */
export default async function AccessPage({ params }: { params: Promise<{ token: string }> }) {
  const [{ t }, { token }] = await Promise.all([getI18n(), params]);
  const A = t.portal.access;
  const link = await peekAuthLink(token);

  return (
    <main className="flex min-h-svh flex-col px-[var(--gutter)] py-8 sm:px-12">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-3">
          <Crest className="h-10" />
          <span className="text-base font-semibold">{t.brand.name}</span>
        </Link>
        <LanguageSwitch />
      </div>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
        {link ? (
          <>
            <h1 className="font-display text-huge">{link.kind === "invite" ? A.titleInvite : A.titleReset}</h1>
            <p className="mb-8 mt-3 text-fg-dim">{tf(A.desc, { phone: formatPhone(link.phone) })}</p>
            <AccessForm token={token} phone={formatPhone(link.phone)} />
          </>
        ) : (
          <div className="card p-6">
            <Icon name="lock" size={22} className="text-accent" />
            <h1 className="mt-4 text-xl font-semibold">{A.invalidTitle}</h1>
            <p className="mt-2 text-sm leading-relaxed text-fg-dim">{A.invalidDesc}</p>
            <LinkButton href="/portal/login" variant="outline" className="mt-6">
              {A.backToLogin}
            </LinkButton>
          </div>
        )}
      </div>
    </main>
  );
}
