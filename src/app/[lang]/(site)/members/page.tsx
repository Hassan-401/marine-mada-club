import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { PersonPhoto } from "@/components/ui/PersonPhoto";
import { Reveal } from "@/components/animations/Reveal";
import { getMembers } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.members.metaTitle, description: t.pages.members.lead, path: "/members", locale });
}

/** The club's departments and the people in each (managed in Admin → Club members). */
export default async function MembersPage() {
  const [{ t }, departments] = await Promise.all([getI18n(), getMembers()]);
  const M = t.pages.members;
  return (
    <>
      <PageHero eyebrow={M.eyebrow} title={M.title} lead={M.lead} crumbs={[{ name: M.crumb, path: "/members" }]} />
      <Container className="flex flex-col gap-14 pb-16 md:gap-20 md:pb-24">
        {departments.length === 0 && <p className="text-fg-dim">{M.empty}</p>}
        {departments.map((d) => (
          <section key={d.id} aria-labelledby={`dept-${d.id}`}>
            <h2 id={`dept-${d.id}`} className="flex items-center gap-3 font-display text-2xl sm:text-3xl">
              <span className="h-6 w-1 rounded-full bg-accent" aria-hidden />
              {d.name}
            </h2>
            <Reveal as="ul" stagger={0.05} className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {d.members.map((m) => (
                <li key={m.id} data-reveal>
                  <article className="card flex h-full flex-col items-center gap-3 p-4 text-center sm:flex-row sm:text-start">
                    <PersonPhoto photo={m.photo} avatar={m.avatar} name={m.name} small sizes="64px" className="h-16 w-16 shrink-0 rounded-full" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-snug sm:text-base">{m.name}</span>
                      <span className="mt-1 block text-xs leading-snug text-accent sm:text-sm">{m.title}</span>
                    </span>
                  </article>
                </li>
              ))}
            </Reveal>
          </section>
        ))}
      </Container>
    </>
  );
}
