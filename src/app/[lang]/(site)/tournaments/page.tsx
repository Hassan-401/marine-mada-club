import type { Metadata } from "next";
import { ComingSoon } from "@/components/public/ComingSoon";
import { PageHero } from "@/components/public/PageHero";
import { Container, SectionHeading, Tag } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { TrophyRoom } from "@/components/public/home/TrophyRoom";
import { getLookups, getTournaments, getTrophies } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";
import { fmt } from "@/lib/time";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.tournaments.metaTitle, description: t.pages.tournaments.metaDesc, path: "/tournaments", image: "squad-photo", locale });
}

export default async function TournamentsPage() {
  const [{ locale, t }, tournaments, trophies, look] = await Promise.all([getI18n(), getTournaments(), getTrophies(), getLookups()]);
  const T = t.pages.tournaments;
  return (
    <>
      <PageHero eyebrow={T.eyebrow} title={T.title} lead={T.lead} crumbs={[{ name: T.crumb, path: "/tournaments" }]} />
      <Container className="pb-16 md:pb-24">
        {tournaments.length === 0 && <ComingSoon />}
        {tournaments.length > 0 && <SectionHeading eyebrow={T.historyEyebrow} title={T.historyTitle} />}
        <Reveal as="ul" stagger={0.05} className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {tournaments.map((tr) => {
            const upcoming = tr.placement === 0;
            return (
              <li key={tr.id} data-reveal className="card flex h-full flex-col">
                <div className="aspect-[16/10] overflow-hidden">
                  <Img slug={tr.image} alt="" sizes="(min-width:1024px) 400px, 50vw" className="h-full w-full" />
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag tone={upcoming ? "red" : tr.placement === 1 ? "gold" : "default"}>{tr.result}</Tag>
                    {tr.teamIds.map((id) => (
                      <Tag key={id} className="hidden sm:inline-flex">
                        {look.team(id).ageGroup}
                      </Tag>
                    ))}
                  </div>
                  <h3 className="mt-3 font-display text-sm leading-snug sm:text-lg">{tr.name}</h3>
                  <p className="mt-2 line-clamp-3 hidden text-sm leading-relaxed text-fg-dim sm:block">{tr.summary}</p>
                  <dl className="mt-auto flex flex-col gap-1 pt-3 text-xs text-mute">
                    <div className="flex items-center gap-1.5">
                      <Icon name="calendar" size={12} className="shrink-0 text-accent" />
                      <dt className="sr-only">{T.dates}</dt>
                      <dd>
                        {fmt(tr.startDate, { day: "numeric", month: "short" }, locale)} – {fmt(tr.endDate, { day: "numeric", month: "short", year: "numeric" }, locale)}
                      </dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Icon name="pin" size={12} className="shrink-0 text-accent" />
                      <dt className="sr-only">{T.location}</dt>
                      <dd className="truncate">{tr.location}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            );
          })}
        </Reveal>
      </Container>
      {trophies.length > 0 && <TrophyRoom trophies={trophies} showLink={false} />}
    </>
  );
}
