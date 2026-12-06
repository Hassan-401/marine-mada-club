import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { PageHero } from "@/components/public/PageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { Icon } from "@/components/ui/Icon";
import { CoachCard } from "@/components/public/CoachCard";
import { FixturesTable } from "@/components/public/matches/FixturesTable";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { getLookups, getMatches, getSquad, getTeam, getTeamSchedule } from "@/services/public";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";
import { fmt, fmtTime } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ locale, t }, tm] = await Promise.all([getI18n(), getTeam((await params).slug)]);
  if (!tm) return {};
  return pageMeta({ title: tm.name, description: tf(t.pages.team.metaDesc, { name: tm.name, season: tm.season }), path: `/teams/${tm.slug}`, locale });
}

const POS_ORDER = ["Goalkeeper", "Defender", "Midfielder", "Forward"] as const;

export default async function TeamPage({ params }: Props) {
  const [{ locale, t }, team, look] = await Promise.all([getI18n(), getTeam((await params).slug), getLookups()]);
  if (!team) notFound();
  const T = t.pages.team;
  const [squad, schedule, { upcoming, results }] = await Promise.all([getSquad(team.id), getTeamSchedule(team.id, 6), getMatches()]);
  const coaches = [team.headCoachId, ...team.assistantCoachIds].map((id) => look.coach(id));
  const fixtures = upcoming.filter((m) => m.teamId === team.id);
  const recent = results.filter((m) => m.teamId === team.id);

  return (
    <>
      <PageHero
        eyebrow={tf(T.eyebrow, { program: look.program(team.programId).name, season: team.season })}
        title={team.name}
        lead={tf(T.lead, { formation: team.formation, coach: coaches[0].name })}
        crumbs={[{ name: t.pages.teams.crumb, path: "/teams" }, { name: team.ageGroup, path: `/teams/${team.slug}` }]}
      />

      <Container className="grid gap-12 pb-16 lg:grid-cols-12">
        {/* Squad */}
        <section className="lg:col-span-7" aria-labelledby="squad">
          <SectionHeading eyebrow={T.squadEyebrow} title={T.squadTitle} />
          <p className="mt-2 text-sm text-mute">{T.squadNote}</p>
          <div className="mt-6 flex flex-col gap-6">
            {POS_ORDER.map((pos) => {
              const list = squad.filter((p) => p.position === pos);
              if (!list.length) return null;
              return (
                <div key={pos}>
                  <p className="mb-2 text-sm font-semibold text-fg-dim">{t.enums.positionPlural[pos]}</p>
                  <Reveal as="ul" stagger={0.04} className="grid grid-cols-2 gap-2">
                    {list.map((p) => (
                      <li key={p.number} data-reveal className="card flex items-center gap-3 px-3 py-2.5 text-sm">
                        <span className="w-7 shrink-0 font-semibold text-accent tabular">{p.number}</span>
                        <span className="truncate">{p.name}</span>
                      </li>
                    ))}
                  </Reveal>
                </div>
              );
            })}
          </div>
        </section>

        {/* Schedule */}
        <section className="lg:col-span-5" aria-labelledby="team-schedule">
          <SectionHeading eyebrow={T.trainingEyebrow} title={T.trainingTitle} />
          <ul className="card mt-6 flex flex-col divide-y divide-fg/[0.07]">
            {schedule.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-wide text-sm">
                    {fmt(s.date, { weekday: "short", day: "numeric", month: "short" }, locale)} · {t.enums.sessionType[s.type]}
                  </p>
                  <p className="mt-1 text-sm text-mute">
                    {fmtTime(s.start, locale)} · {s.location}
                  </p>
                </div>
                <AddToCalendar compact item={{ title: `${team.ageGroup} — ${tf(t.common.training, { type: t.enums.sessionType[s.type] })}`, start: `${s.date}T${s.start}:00`, end: `${s.date}T${s.end}:00`, location: s.location, uid: s.id }} />
              </li>
            ))}
          </ul>
        </section>
      </Container>

      <section className="bg-paper-900 py-16">
        <Container>
          <SectionHeading eyebrow={T.fixturesEyebrow} title={T.fixturesTitle} />
          {fixtures.length || recent.length ? (
            <div className="mt-6">
              <FixturesTable matches={[...fixtures, ...recent]} team={look.team} highlightId={fixtures[0]?.id} caption={T.fixturesTitle} />
            </div>
          ) : (
            <p className="mt-6 text-mute">{T.noFixtures}</p>
          )}
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <SectionHeading eyebrow={T.staffEyebrow} title={T.staffTitle} />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {coaches.map((c) => (
              <CoachCard key={c.id} coach={c} teams={c.teamIds.map((id) => look.team(id).ageGroup)} />
            ))}
          </div>
          <Link href="/teams" className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
            <Icon name="arrowLeft" size={14} /> {T.allTeams}
          </Link>
        </Container>
      </section>
    </>
  );
}
