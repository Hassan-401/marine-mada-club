import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { getStaffSession, trainingBoard } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { TrainingBoard } from "@/components/admin/TrainingBoard";
import { addDays, today } from "@/lib/time";
import type { AttendanceStatus } from "@/types/domain";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.training };
}

export default async function TrainingPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const [t, session, { session: initial }] = await Promise.all([getDict(), getStaffSession(), searchParams]);
  const P = t.admin.pages.training;
  const now = today();
  const { teams, players, sessions, marks: rows } = await trainingBoard(session, addDays(now, -35), addDays(now, 21));
  const ids = new Set(sessions.map((s) => s.id));
  const marks: Record<string, Record<string, AttendanceStatus>> = {};
  for (const a of rows) (marks[a.sessionId] ??= {})[a.playerId] = a.status;
  return (
    <div className="mx-auto max-w-[1300px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <TrainingBoard
        sessions={sessions}
        teams={teams.map((tm) => ({ id: tm.id, ageGroup: tm.ageGroup, color: tm.color }))}
        roster={players.map((p) => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, number: p.number, position: p.position, teamId: p.teamId }))}
        marks={marks}
        initialSession={initial && ids.has(initial) ? initial : undefined}
        canCreateFor={teams.map((tm) => tm.id)}
      />
    </div>
  );
}
