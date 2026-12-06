import "server-only";
import { cache } from "react";
import { today } from "@/lib/time";
import type { Match } from "@/types/domain";
import * as repo from "@/server/repo";
import { getSiteSettings } from "./settings";
import { redirect } from "next/navigation";
import { localePath } from "@/i18n/config";
import { currentLocale as requestLocale } from "./locale";
import { readSession } from "./auth";
import { all } from "@/server/db";

/**
 * Public read-model. Never returns private player data: no DOB, parents,
 * medical notes, assessments or private media. Player names only appear
 * where the academy already publishes them (match reports, news).
 * Everything is returned in the request's language. Lists are memoised per
 * request with React `cache`, so a page that needs them twice queries once.
 *
 * The club site is members-only: every read goes through `currentLocale` below,
 * which checks the session. (The (site) layout redirects too, but Next renders
 * pages in parallel with layouts, so the data layer must refuse on its own.)
 */
async function currentLocale() {
  const locale = await requestLocale();
  if (!(await readSession())) redirect(localePath(locale, "/welcome"));
  return locale;
}

const programs = cache(async () => repo.programs(await currentLocale()));
const coaches = cache(async () => (await repo.coaches(await currentLocale(), { publicOnly: true })).map((c) => repo.omit(c, "email", "phone")));
const teams = cache(async () => repo.teams(await currentLocale()));
const allMatches = cache(async () => repo.matches(await currentLocale()));

export const getPrograms = programs;
export const getProgram = async (slug: string) => (await programs()).find((p) => p.slug === slug) ?? null;

export const getCoaches = coaches;
export const getStaff = cache(async () => (await repo.staff(await currentLocale(), { publicOnly: true })).map((s) => repo.omit(s, "phone")));
/** The members page: each department with its people (no phone numbers). */
export const getMembers = cache(async () => {
  const l = await currentLocale();
  const [depts, people] = await Promise.all([repo.departments(l), repo.staff(l, { publicOnly: true })]);
  return depts
    .map((d) => ({ ...d, members: people.filter((p) => p.departmentId === d.id).map((p) => repo.omit(p, "phone")) }))
    .filter((d) => d.members.length > 0);
});

/** Other activities, each with whether the signed-in member already booked it. */
export async function getActivities() {
  const l = await currentLocale();
  const session = (await readSession())!;
  const [list, mine] = await Promise.all([
    repo.activities(l),
    all<{ activity_id: string; status: string }>("SELECT activity_id, status FROM activity_bookings WHERE user_id = ?", session.user.id),
  ]);
  const booked = new Map(mine.map((b) => [b.activity_id, b.status]));
  return list.map((a) => ({ ...a, booking: booked.get(a.id) as "new" | "contacted" | "closed" | undefined }));
}
export const getTeams = teams;
export const getTeam = async (slug: string) => (await teams()).find((t) => t.slug === slug) ?? null;

/** Lookup maps for rendering lists without one query per row. */
export async function getLookups() {
  const [ts, cs, ps] = await Promise.all([teams(), coaches(), programs()]);
  const team = new Map(ts.map((t) => [t.id, t]));
  const coach = new Map(cs.map((c) => [c.id, c]));
  const program = new Map(ps.map((p) => [p.id, p]));
  return {
    team: (id: string) => team.get(id)!,
    coach: (id: string) => coach.get(id)!,
    program: (id: string) => program.get(id)!,
  };
}

/** Public squad list: first name + initial, number, position. No DOB/parents. */
export async function getSquad(teamId: string) {
  return (await repo.players(await currentLocale(), { teamIds: [teamId], status: "active" })).map((p) => ({
    number: p.number,
    name: `${p.firstName} ${p.lastName.charAt(0)}.`,
    position: p.position,
  }));
}

export async function getTeamSchedule(teamId: string, limit = 6) {
  return repo.sessions(await currentLocale(), { teamIds: [teamId], from: today(), status: "scheduled", limit });
}

export async function getMatches() {
  const all = await allMatches();
  return {
    upcoming: all.filter((m) => m.status === "upcoming"),
    results: all.filter((m) => m.status === "finished").reverse(),
  };
}
export const getMatch = async (slug: string) => (await allMatches()).find((m) => m.slug === slug) ?? null;
export async function getNextMatch() {
  return (await allMatches()).find((m) => m.status === "upcoming") ?? null;
}
/** Home fixtures strip: the last result, the next match and the one after it. */
export async function getMatchStrip() {
  const { upcoming, results } = await getMatches();
  const next = upcoming[0] ?? null;
  return { matches: [results[0], upcoming[0], upcoming[1]].filter(Boolean) as Match[], nextId: next?.id };
}
/** Latest result that has a written report (falls back to the latest result). */
export async function getFeaturedResult() {
  const { results } = await getMatches();
  return results.find((m) => m.report) ?? results[0] ?? null;
}

export const getTournaments = cache(async () => repo.tournaments(await currentLocale()));
export const getTrophies = cache(async () => repo.trophies(await currentLocale()));

export const getNews = cache(async () => repo.news(await currentLocale()));
export const getArticle = async (slug: string) => (await repo.news(await currentLocale(), { slug }))[0] ?? null;

export async function getGallery() {
  return repo.media(await currentLocale(), { visibility: "public" });
}

/** Next occurrence of each weekly session for a team (for the schedule teaser). */
export async function getWeeklySchedule(teamSlug: string) {
  const all = await teams();
  const team = all.find((t) => t.slug === teamSlug) ?? all[0];
  if (!team) return { team: null, week: [] };
  const upcoming = await repo.sessions(await currentLocale(), { teamIds: [team.id], from: today(), status: "scheduled", limit: 20 });
  const seen = new Set<string>();
  const week = [];
  for (const s of upcoming) {
    const key = s.type + s.start;
    if (seen.has(key)) continue;
    seen.add(key);
    week.push(s);
    if (week.length === 3) break;
  }
  return { team, week };
}

/** The intro video under the hero: the one chosen in Admin → Site settings, or the built-in clip. */
export async function getClubFilm() {
  await currentLocale();
  const { introVideo } = await getSiteSettings();
  if (introVideo) {
    const [item] = await repo.media(await currentLocale(), { id: introVideo, visibility: "public" });
    if (item?.type === "video") return item.url ? { src: item.url } : { src: `/media/video/${item.src}.mp4`, poster: `/media/video/${item.src}-poster.webp` };
  }
  return { src: "/media/video/club-film.mp4", poster: "/media/video/club-film-poster.webp" };
}
