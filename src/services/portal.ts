import "server-only";
import { cache } from "react";
import { attendanceSummary } from "@/lib/stats";
import { now, today } from "@/lib/time";
import type { CalendarEvent, Session } from "@/types/domain";
import * as repo from "@/server/repo";
import { currentLocale } from "./locale";
import { requireRole } from "./auth";
import { assertCanViewPlayer, canViewMedia } from "./policies";

/**
 * Player Portal read-model. Each player signs in to their own account; every
 * function re-verifies ownership server-side.
 */
export const getPlayerContext = cache(async () => {
  const session = await requireRole("player");
  const child = await assertCanViewPlayer(session, session.player!.id);
  return { session, child };
});

/** Everything the portal shows for one child (memoised per request: layout + page share it). */
export const childData = cache(async (session: Session, playerId: string) => {
  const player = await assertCanViewPlayer(session, playerId);
  const l = await currentLocale();
  const t = today();
  const nowIso = now().toISOString();
  const ids = [player.id];

  const [teams, coaches, programs, assessments, attendance, upcomingSessions, matches, goals, feedback, milestones, journey, media, notifications] = await Promise.all([
    repo.teams(l),
    repo.coaches(l),
    repo.programs(l),
    repo.assessments(l, { playerIds: ids, publishedOnly: true }),
    repo.attendance(l, { playerIds: ids }),
    repo.sessions(l, { teamIds: [player.teamId], from: t, status: "scheduled" }),
    repo.matches(l, { teamIds: [player.teamId] }),
    repo.goals(l, ids),
    repo.feedback(l, ids),
    repo.milestones(l, ids),
    repo.journey(l, player.id),
    repo.media(l, { visibility: "private", playerIds: ids }),
    repo.notifications(l, { playerIds: ids, teamIds: [player.teamId], userId: session.user.id }),
  ]);
  const team = teams.find((x) => x.id === player.teamId)!;

  return {
    player,
    team,
    coaches: coaches.filter((c) => player.coachIds.includes(c.id)).map((c) => repo.omit(c, "email", "phone")),
    program: programs.find((p) => p.id === player.programId) ?? programs[0],
    assessments,
    attendance,
    attendanceThisMonth: attendanceSummary(attendance.filter((a) => a.date.slice(0, 7) === t.slice(0, 7) || a.date.slice(0, 7) === prevMonth(t))),
    attendanceSeason: attendanceSummary(attendance),
    nextSession: upcomingSessions[0] ?? null,
    upcomingSessions,
    nextMatch: matches.find((m) => m.status === "upcoming" && m.date >= nowIso) ?? null,
    matches,
    goals,
    feedback,
    milestones,
    journey,
    media: media.filter((m) => canViewMedia(session, m)).map((m) => repo.omit(m, "r2Key", "mime")),
    notifications,
    unread: notifications.filter((n) => !n.readBy.includes(session.user.id)).length,
  };
});

function prevMonth(t: string) {
  // On the first days of a month the "current" window would be nearly empty;
  // the dashboard shows the most recent full month alongside.
  const d = new Date(t + "T12:00:00");
  if (d.getDate() > 7) return t.slice(0, 7);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Calendar items; titles are built by the UI from `kind`/`type` so they translate. */
export async function childCalendar(session: Session, playerId: string): Promise<CalendarEvent[]> {
  const player = await assertCanViewPlayer(session, playerId);
  const l = await currentLocale();
  const t = today();
  const [sessions, matches, tournaments, extra] = await Promise.all([
    repo.sessions(l, { teamIds: [player.teamId], from: t }),
    repo.matches(l, { teamIds: [player.teamId], status: "upcoming" }),
    repo.tournaments(l),
    repo.calendarEvents(l, { from: t, teamIds: [player.teamId] }),
  ]);
  const events: CalendarEvent[] = [];
  for (const s of sessions) {
    events.push({ id: s.id, kind: "training", title: s.type, start: `${s.date}T${s.start}:00`, end: `${s.date}T${s.end}:00`, location: s.location, teamId: s.teamId, detail: s.focus });
  }
  for (const m of matches) {
    const end = new Date(new Date(m.date).getTime() + 90 * 60000).toISOString();
    events.push({ id: m.id, kind: "match", title: m.opponent, start: m.date, end, location: m.venue, teamId: m.teamId, detail: m.competition });
  }
  for (const tr of tournaments) {
    if (!tr.teamIds.includes(player.teamId) || tr.endDate < t) continue;
    events.push({ id: tr.id, kind: "tournament", title: tr.name, start: `${tr.startDate}T08:00:00`, end: `${tr.endDate}T20:00:00`, location: tr.location, detail: tr.summary });
  }
  events.push(...extra);
  return events.sort((a, b) => a.start.localeCompare(b.start));
}
