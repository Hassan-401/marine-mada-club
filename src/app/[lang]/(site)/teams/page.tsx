import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { getLookups, getTeams } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.teams.metaTitle, description: t.pages.teams.metaDesc, path: "/teams", locale });
}

export default async function TeamsPage() {
  const [{ t }, teams, look] = await Promise.all([getI18n(), getTeams(), getLookups()]);
  const T = t.pages.teams;
  return (
    <>
      <PageHero eyebrow={T.eyebrow} title={T.title} lead={T.lead} crumbs={[{ name: T.crumb, path: "/teams" }]} />
      <Container className="pb-16 md:pb-24">
        <Reveal as="ul" stagger={0.05} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {teams.map((tm) => {
            const coach = look.coach(tm.headCoachId);
            return (
              <li key={tm.id} data-reveal className="card group relative flex h-full flex-col p-4 transition-shadow duration-300 hover:shadow-lg sm:p-6">
                <span className="h-1 w-8 rounded-full" style={{ background: tm.color }} />
                <h2 className="mt-4 font-display text-xl sm:text-2xl">
                  <Link href={`/teams/${tm.slug}`} className="after:absolute after:inset-0">
                    {tm.ageGroup}
                  </Link>
                </h2>
                <p className="mt-1 text-xs text-fg-dim sm:text-sm">{look.program(tm.programId).name}</p>
                <dl className="mt-auto grid grid-cols-1 gap-2 border-t border-fg/10 pt-3 text-xs sm:mt-5 sm:grid-cols-3 sm:text-sm">
                  <div>
                    <dt className="text-mute">{T.coach}</dt>
                    <dd className="font-medium">{coach.name.split(" ")[0]}</dd>
                  </div>
                  {tm.formation && (
                    <div>
                      <dt className="text-mute">{T.shape}</dt>
                      <dd className="font-medium" dir="ltr">
                        {tm.formation}
                      </dd>
                    </div>
                  )}
                  <div className="hidden sm:block">
                    <dt className="text-mute">{T.season}</dt>
                    <dd className="font-medium">{tm.season}</dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </Reveal>
      </Container>
    </>
  );
}
