import "server-only";
import { cache } from "react";
import { intlLocale } from "@/i18n/config";
import { overall } from "@/lib/stats";
import { today } from "@/lib/time";
import type { Player, Session } from "@/types/domain";
import * as repo from "@/server/repo";
import { currentLocale } from "./locale";
import { requireOwner, requireRole } from "./auth";
import { all } from "@/server/db";
import { coachTeamIds } from "./policies";

/**
 * Admin / coach read-model. Admins see everything; coaches are scoped to the
 * teams they lead or assist. Scoping happens here (server), not in the UI.
 */
export async function getStaffSession() {
  return requireRole("admin", "coach");
}

/** Ids and players the session may manage. */
export const scope = cache(async (session: Session) => {
  const l = await currentLocale();
  const isAdmin = session.user.role === "admin";
  const teams = await repo.teams(l);
  const teamIds = isAdmin ? teams.map((t) => t.id) : coachTeamIds(session);
  const players = teamIds.length ? await repo.players(l, { teamIds }) : [];
  return { isAdmin, teamIds, teams: teams.filter((t) => teamIds.includes(t.id)), players, playerIds: new Set(players.map((p) => p.id)) };
});

export async function playerRows(session: Session) {
  const l = await currentLocale();
  const { players } = await scope(session);
  const ids = players.map((p) => p.id);
  const admin = session.user.role === "admin";
  const [teams, coaches, parents, latest, rates, accounts] = await Promise.all([
    repo.teams(l),
    repo.coaches(l),
    admin ? repo.parents() : Promise.resolve([]),
    repo.latestAssessments(l, ids),
    repo.attendanceRates(ids),
    admin ? repo.playerAccounts(ids) : Promise.resolve(new Map<string, never>()),
  ]);
  return players.map((p) => {
    const acct = accounts.get(p.id);
    const team = teams.find((t) => t.id === p.teamId);
    const last = latest.get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      name: `${p.firstName} ${p.lastName}`,
      firstName: p.firstName,
      lastName: p.lastName,
      number: p.number,
      position: p.position,
      dob: p.dob,
      teamId: p.teamId,
      team: team?.ageGroup ?? "—",
      coachIds: p.coachIds,
      coach: coaches.find((c) => c.id === p.coachIds[0])?.name ?? "—",
      // Coaches don't get parents' names in the list; admins do.
      parents: parents.filter((pa) => p.parentIds.includes(pa.id)).map((pa) => pa.name).join(", "),
      parentIds: session.user.role === "admin" ? p.parentIds : [],
      overall: last ? overall(last.scores) : null,
      attendance: rates.get(p.id) ?? 0,
      status: p.status,
      joinedAt: p.joinedAt,
      // Sign-in account (admins only): phone + status.
      phone: acct?.phone ?? "",
      account: acct?.status ?? null,
    };
  });
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export async function overview(session: Session) {
  const l = await currentLocale();
  const { teamIds, teams, players, playerIds } = await scope(session);
  const ids = [...playerIds];
  const t = today();
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(t + "T12:00:00");
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    months.push(monthKey(d));
  }
  // "This month" = current month once a week of data exists, otherwise the previous one.
  const thisMonth = Number(t.slice(8, 10)) > 7 ? months[5] : months[4];

  const [sessionsAhead, byMonth, pendingAssessments, matches, coachCount, parentCount, newApps, recentApplications, programs, delivered] = await Promise.all([
    repo.sessions(l, { teamIds, from: t, status: "scheduled", limit: 40 }),
    repo.attendanceByMonthRate(ids, months[0] + "-01"),
    repo.countPendingAssessments(ids, t.slice(0, 7) + "-01"),
    repo.matches(l, { teamIds, status: "upcoming" }),
    session.user.role === "admin" ? repo.coaches(l).then((c) => c.length) : Promise.resolve(0),
    session.user.role === "admin" ? repo.parents().then((p) => p.length) : Promise.resolve(0),
    session.user.role === "admin" ? repo.countNewLeads() : Promise.resolve(0),
    session.user.role === "admin" ? repo.registrations().then((r) => r.slice(0, 4)) : Promise.resolve([]),
    repo.programs(l),
    repo.countSessions(teamIds, "completed"),
  ]);

  return {
    counts: { players: players.length, teams: teamIds.length, coaches: coachCount, parents: parentCount, applications: newApps },
    attendanceRate: byMonth.get(thisMonth) ?? 0,
    attendanceTrend: months.map((m) => ({
      label: new Date(m + "-15").toLocaleString(intlLocale(l), { month: "short" }),
      value: byMonth.get(m) ?? 0,
    })),
    sessionsToday: sessionsAhead.filter((s) => s.date === t),
    upcoming: sessionsAhead.slice(0, 8),
    pendingAssessments,
    nextMatches: matches,
    recentApplications,
    teams,
    programs,
    delivered,
  };
}

/** Select options for staff forms. Coaches only get the players of their own teams and no parents. */
export async function lookups() {
  const session = await getStaffSession();
  const l = await currentLocale();
  const isAdmin = session.user.role === "admin";
  const [teams, coaches, programs, parents, players] = await Promise.all([
    repo.teams(l),
    repo.coaches(l),
    repo.programs(l),
    isAdmin ? repo.parents() : Promise.resolve([]),
    isAdmin ? repo.players(l) : scope(session).then((x) => x.players),
  ]);
  return {
    teams: teams.map((t) => ({ id: t.id, label: t.name, ageGroup: t.ageGroup })),
    coaches: coaches.map((c) => ({ id: c.id, label: c.name })),
    programs: programs.map((p) => ({ id: p.id, label: `${p.name} (${p.ages})` })),
    parents: parents.map((p) => ({ id: p.id, label: p.name })),
    players: players.map((p) => ({ id: p.id, label: `${p.firstName} ${p.lastName}`, teamId: p.teamId })),
  };
}

/* ── Admin-only lists (each re-checks the role) ───────────────── */

async function adminLocale() {
  await requireRole("admin");
  return currentLocale();
}

/** Media and News are also open to media staff. */
async function contentLocale() {
  await requireRole("admin", "media");
  return currentLocale();
}

/** Players and teams to tag media with (names only — enough for media staff). */
export async function mediaLookups() {
  const l = await contentLocale();
  const [teams, players] = await Promise.all([repo.teams(l), repo.players(l)]);
  return {
    teams: teams.map((t) => ({ id: t.id, label: t.name, ageGroup: t.ageGroup })),
    players: players.map((p) => ({ id: p.id, label: `${p.firstName} ${p.lastName}`, teamId: p.teamId })),
  };
}

export const adminData = {
  async teams() {
    return repo.teams(await currentLocale());
  },
  async programs() {
    return repo.programs(await currentLocale());
  },
  async coaches() {
    return repo.coaches(await adminLocale());
  },
  async parents() {
    await requireRole("admin");
    return repo.parents();
  },
  async players() {
    return repo.players(await adminLocale());
  },
  async matches() {
    return repo.matches(await adminLocale());
  },
  async tournaments() {
    return repo.tournaments(await adminLocale());
  },
  async media() {
    return (await repo.media(await contentLocale())).map((m) => repo.omit(m, "r2Key", "mime"));
  },
  async news() {
    return repo.news(await contentLocale(), { includeDrafts: true });
  },
  async notifications() {
    return repo.notifications(await adminLocale(), { limit: 100 });
  },
  async registrations() {
    await requireRole("admin");
    return repo.registrations();
  },
  async newApplications() {
    return repo.countNewApplications();
  },
  async messages() {
    await requireRole("admin");
    return repo.contactMessages();
  },
  newMessages: repo.countNewMessages,
  async leads() {
    await requireRole("admin");
    return repo.leads();
  },
  newLeads: repo.countNewLeads,
  async staff() {
    return repo.staff(await adminLocale());
  },
  async departments() {
    return repo.departments(await adminLocale());
  },
  async activities() {
    return repo.activities(await adminLocale());
  },
  async activityBookings() {
    return repo.activityBookings(await adminLocale());
  },
  newActivityBookings: repo.countNewActivityBookings,
  async categories() {
    return (await repo.programs(await adminLocale())).map((p) => ({ id: p.id, name: p.name, category: p.category ?? "" }));
  },
  teamCounts: repo.teamCounts,
  weeklySessionDays: repo.weeklySessionDays,
  familiesByTeam: repo.familiesByTeam,
};

/** Data for one player's staff page (caller has already scoped the player). Coaches see their own players' parent contacts. */
export async function staffPlayerDetail(player: Player) {
  const l = await currentLocale();
  const ids = [player.id];
  const [assessments, attendance, goals, milestones, parents] = await Promise.all([
    repo.assessments(l, { playerIds: ids }),
    repo.attendance(l, { playerIds: ids }),
    repo.goals(l, ids),
    repo.milestones(l, ids),
    player.parentIds.length ? repo.parents({ ids: player.parentIds }) : Promise.resolve([]),
  ]);
  return { assessments, attendance, goals, milestones, parents };
}

/** Sessions in a window + their attendance marks, scoped to the session's teams. */
export async function trainingBoard(session: Session, from: string, to: string) {
  const l = await currentLocale();
  const { teamIds, teams, players } = await scope(session);
  const sessions = teamIds.length ? await repo.sessions(l, { teamIds, from, to }) : [];
  const marks = sessions.length ? await repo.attendance(l, { sessionIds: sessions.map((s) => s.id) }) : [];
  return { teams, players, sessions, marks };
}

export async function assessmentBoard(session: Session) {
  const l = await currentLocale();
  const { players, teams } = await scope(session);
  const ids = players.map((p) => p.id);
  const [latest, recent, coaches] = await Promise.all([repo.latestAssessments(l, ids), repo.recentAssessments(l, ids, 8), repo.coaches(l)]);
  return { players, teams, latest, recent, coaches };
}

/** Owner → Accounts: the office and media staff accounts. */
export async function accountsBoard() {
  await requireOwner();
  const l = await currentLocale();
  const rows = await all("SELECT * FROM users WHERE role = 'admin' AND admin_level = 'office' ORDER BY created_at");
  return rows
    .map((r) => repo.mapUser(r, l))
    .map((u) => ({ id: u.id, name: u.name, phone: u.phone, avatar: u.avatar, status: u.status, level: u.adminLevel === "media" ? ("media" as const) : ("office" as const) }));
}
