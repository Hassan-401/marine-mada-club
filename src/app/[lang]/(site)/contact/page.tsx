import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { LocationBlock, hasClubLocation } from "@/components/public/LocationBlock";
import { ContactForm } from "@/components/forms/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/animations/Reveal";
import { site } from "@/lib/site";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.contact.metaTitle, description: t.pages.contact.metaDesc, path: "/contact", locale });
}

export default async function ContactPage() {
  const { locale, t } = await getI18n();
  const C = t.pages.contact;
  return (
    <>
      <PageHero eyebrow={C.eyebrow} title={C.title} lead={C.lead} crumbs={[{ name: C.crumb, path: "/contact" }]} />
      <Container className="grid gap-10 pb-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>
        <aside className="card flex h-fit flex-col p-2 lg:col-span-4 lg:col-start-9">
          {[
            { icon: "phone" as const, label: C.phone, value: site.contact.phone, href: site.contact.phoneHref, ltr: true },
            { icon: "message" as const, label: C.whatsapp, value: C.whatsappValue, href: site.contact.whatsapp, ltr: false },
            { icon: "mail" as const, label: C.email, value: site.contact.email, href: `mailto:${site.contact.email}`, ltr: true },
          ].map((c) => (
            <Reveal key={c.label}>
              <a href={c.href} className="group flex items-center gap-4 rounded-xl p-3 transition-colors hover:bg-fg/[0.03]" target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/[0.08] text-accent">
                  <Icon name={c.icon} size={18} />
                </span>
                <span>
                  <span className="block text-xs text-mute">{c.label}</span>
                  <span className="block font-medium" dir={c.ltr ? "ltr" : undefined}>
                    {c.value}
                  </span>
                </span>
              </a>
            </Reveal>
          ))}
        </aside>
      </Container>
      {(await hasClubLocation(locale)) && (
        <section className="pb-16">
          <Container>
            <SectionHeading eyebrow={C.locationEyebrow} title={C.locationTitle} className="mb-8" />
            <LocationBlock />
          </Container>
        </section>
      )}
      <section className="bg-paper-900 py-16 md:py-20">
        <Container className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow={C.faqEyebrow} title={C.faqTitle} />
          </div>
          <div className="card px-5 lg:col-span-7 lg:col-start-6">
            {C.faq.map((f) => (
              <details key={f.q} className="group border-b border-fg/[0.07] py-4 last:border-0 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-medium">
                  {f.q}
                  <Icon name="plus" size={18} className="shrink-0 text-accent transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-fg-dim">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
