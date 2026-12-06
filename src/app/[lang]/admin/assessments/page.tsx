import type { Metadata } from "next";
import { getDict, getLocale } from "@/i18n/server";
import { assessmentBoard, getStaffSession } from "@/services/admin";
import { Empty, PageHeader } from "@/components/dashboard/ui";
import { AssessmentStudio } from "@/components/admin/AssessmentStudio";
import { overall } from "@/lib/stats";
import { fmt, today } from "@/lib/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.assessments };
}

export default async function AssessmentsPage({ searchParams }: { searchParams: Promise<{ player?: string }> }) {
  const [t, locale, session, { player }] = await Promise.all([getDict(), getLocale(), getStaffSession(), searchParams]);
  const P = t.admin.pages.assessments;
  const { players, teams, latest, recent, coaches } = await assessmentBoard(session);
  const period = fmt(today(), { month: "long", year: "numeric" }, locale);
  const rows = recent.map((a) => {
    const p = players.find((x) => x.id === a.playerId)!;
    return { id: a.id, player: `${p.firstName} ${p.lastName}`, period: a.period, overall: overall(a.scores), coach: coaches.find((c) => c.id === a.coachId)?.name ?? "", date: a.date };
  });

  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      {players.length === 0 ? (
        <Empty icon="trend" title={t.admin.noPlayersYet} />
      ) : (
      <AssessmentStudio
        initial={player}
        period={period}
        recent={rows}
        players={players.map((p) => {
          const l = latest.get(p.id);
          const team = teams.find((t) => t.id === p.teamId);
          return { id: p.id, slug: p.slug, name: `${p.firstName} ${p.lastName}`, number: p.number, team: team?.ageGroup ?? "—", teamId: p.teamId, position: p.position, last: l ? { period: l.period, date: l.date, scores: l.scores } : undefined };
        })}
      />
      )}
    </div>
  );
}
