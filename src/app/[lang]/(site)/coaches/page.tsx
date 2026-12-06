import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { PersonPhoto } from "@/components/ui/PersonPhoto";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/animations/Reveal";
import { getCoaches, getLookups } from "@/services/public";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.coaches.metaTitle, description: t.pages.coaches.metaDesc, path: "/coaches", image: "coach-watching", locale });
}

/** Coaching staff with their groups (everyone else is on the members page). Only real details are shown. */
export default async function CoachesPage() {
  const [{ t }, coaches, look] = await Promise.all([getI18n(), getCoaches(), getLookups()]);
  const C = t.pages.coaches;
  return (
    <>
      <PageHero eyebrow={C.eyebrow} title={C.title} lead={C.lead} crumbs={[{ name: C.crumb, path: "/coaches" }]} />
      <Container className="pb-16 md:pb-24">
        <Reveal as="ul" stagger={0.05} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {coaches.map((c) => (
            <li key={c.id} id={c.slug} data-reveal className="scroll-mt-28">
              <article className="card flex h-full flex-col">
                <div className="aspect-[4/5] overflow-hidden">
                  <PersonPhoto photo={c.photo} avatar={c.avatar} name={c.name} sizes="(min-width:1024px) 240px, 50vw" className="h-full w-full" />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="font-display text-base leading-snug sm:text-lg">{c.name}</h2>
                  <p className="mt-1 text-xs font-medium text-accent sm:text-sm">{c.title}</p>
                  {c.bio && <p className="mt-2 text-xs leading-relaxed text-fg-dim">{c.bio}</p>}
                  {c.licenses.length > 0 && (
                    <p className="mt-2 flex flex-col gap-1 text-xs">
                      {c.licenses.map((l) => (
                        <span key={l} className="flex items-center gap-1.5">
                          <Icon name="shield" size={12} className="shrink-0 text-accent" />
                          {l}
                        </span>
                      ))}
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap gap-1 pt-3">
                    {c.yearsExperience > 0 && <span className="rounded-full bg-fg/[0.05] px-2 py-0.5 text-[11px]">{tf(t.common.yearsShort, { n: c.yearsExperience })}</span>}
                    {c.teamIds.slice(0, 3).map((id) => (
                      <span key={id} className="rounded-full border border-fg/15 px-2 py-0.5 text-[11px]" dir="ltr">
                        {look.team(id).ageGroup}
                      </span>
                    ))}
                    {c.teamIds.length > 3 && <span className="rounded-full border border-fg/15 px-2 py-0.5 text-[11px]">{C.allGroups}</span>}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </Reveal>

      </Container>
    </>
  );
}
