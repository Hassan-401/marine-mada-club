"use server";

import { z } from "zod";
import { endAllSessions, isMediaOnly, isOwner, requireRole } from "@/services/auth";
import { canEditPlayerRecords, coachTeamIds } from "@/services/policies";
import { currentLocale } from "@/services/locale";
import { flatten, type FieldErrors } from "@/lib/validation";
import { normalizePhone } from "@/lib/phone";
import { dictionaries } from "@/i18n/dictionaries";
import { SKILLS, type Session } from "@/types/domain";
import { all, batch, env, first, run, stmt } from "@/server/db";
import { hashPassword, newId } from "@/server/crypto";
import { auditStmt } from "@/server/guard";
import { insertStmt, mergeI18n, relinkStmts, uniqueSlug, updateStmt } from "@/server/write";
import { createAuthLink } from "@/server/invites";
import { sizedBody } from "@/server/storage";
import { pushToUsers, vapidFrom } from "@/server/push";
import * as repo from "@/server/repo";

/**
 * Admin / coach mutations. Every action re-checks the role and the record
 * scope on the server, validates input with zod, writes to D1 in one atomic
 * batch, and records an audit-log row in the same batch.
 *
 * Text fields are bilingual: a save writes the language the editor is using
 * and keeps the other one (see src/server/i18n.ts).
 */

/** `error` / field errors are codes; the UI maps them through `dash.errors`. */
type Result = { ok: true; id: string; inviteUrl?: string } | { ok: false; errors?: FieldErrors; error?: string; count?: number };

const s = {
  name: z.string().trim().min(2, "required").max(80),
  email: z.string().trim().toLowerCase().email("email").max(120),
  optEmail: z.string().trim().toLowerCase().email("email").max(120).optional().or(z.literal("")),
  /** Normalised phone (lib/phone.ts): the sign-in identifier for players and staff. */
  phone: z.string().trim().max(24).transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)),
  optPhone: z
    .string()
    .trim()
    .max(24)
    .transform((v, ctx) => (v ? (normalizePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)) : null)),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date"),
  id: z.string().min(3, "required").max(40),
  ids: z.array(z.string().max(40)).max(200),
};

const SCHEMAS = {
  player: z.object({
    firstName: s.name,
    lastName: s.name,
    dob: s.date,
    number: z.coerce.number().int().min(1, "number").max(99, "number"),
    position: z.enum(["Goalkeeper", "Defender", "Midfielder", "Forward"], { message: "position" }),
    teamId: s.id,
    coachIds: s.ids.min(1, "coachRequired"),
    parentIds: s.ids.default([]),
    status: z.enum(["active", "trial", "inactive"]),
    phone: s.optPhone.default(""),
  }),
  parent: z.object({
    name: s.name,
    email: s.optEmail,
    phone: s.phone,
    relationship: z.enum(["Father", "Mother", "Guardian"], { message: "relationship" }),
    playerIds: s.ids.default([]),
  }),
  coach: z.object({
    name: s.name,
    title: z.string().trim().min(2, "required").max(80),
    phone: s.phone,
    email: s.optEmail,
    yearsExperience: z.coerce.number().int().min(0).max(60),
    licenses: z.array(z.string().trim().min(1).max(80)).min(1, "licenseRequired").max(20),
    teamIds: s.ids.default([]),
    /** Set by the owner: required for a new coach, optional on edit (empty keeps the current one). */
    password: z.string().max(200).default(""),
  }),
  team: z.object({
    name: s.name,
    ageGroup: z.string().trim().min(2, "required").max(20),
    headCoachId: s.id,
    formation: z.string().trim().max(12).optional().or(z.literal("")),
  }),
  session: z.object({
    teamId: s.id,
    date: s.date,
    start: z.string().regex(/^\d{2}:\d{2}$/, "time"),
    end: z.string().regex(/^\d{2}:\d{2}$/, "time"),
    location: z.string().trim().min(2, "required").max(120),
    type: z.enum(["Technical", "Tactical", "Fitness", "Finishing", "Goalkeeping", "Match Prep", "Recovery"], { message: "sessionType" }),
    focus: z.string().max(120).optional().or(z.literal("")),
  }),
  match: z.object({
    teamId: s.id,
    opponent: s.name,
    competition: z.string().trim().min(2, "required").max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "dateTime"),
    venue: z.string().trim().min(2, "required").max(120),
    home: z.enum(["home", "away"]),
  }),
  tournament: z.object({
    name: s.name,
    startDate: s.date,
    endDate: s.date,
    location: z.string().trim().min(2, "required").max(120),
    teamIds: s.ids.min(1, "teamsRequired"),
    result: z.string().optional().or(z.literal("")),
    summary: z.string().max(400).optional().or(z.literal("")),
  }),
  staff: z.object({
    name: s.name,
    title: z.string().trim().min(2, "required").max(120),
    phone: s.optPhone.default(""),
    departmentId: z.string().max(40).optional().or(z.literal("")),
    sortOrder: z.coerce.number().int().min(0).max(999).default(99),
  }),
  news: z.object({
    title: z.string().trim().min(8, "headline").max(140),
    category: z.enum(["Tournament", "Match Report", "Academy", "Achievement", "Event"]),
    excerpt: z.string().trim().min(20, "excerpt").max(300),
    body: z.string().trim().min(40, "article").max(20000),
  }),
} as const;

export type Entity = keyof typeof SCHEMAS;

/** Which roles may create/update each entity (coaches are further scoped below). */
const WRITERS: Record<Entity, ("admin" | "coach")[]> = {
  player: ["admin"],
  parent: ["admin"],
  coach: ["admin"],
  team: ["admin"],
  session: ["admin", "coach"],
  match: ["admin"],
  tournament: ["admin"],
  news: ["admin"],
  staff: ["admin"],
};

const TABLE: Record<Entity, string> = {
  player: "players",
  parent: "parents",
  coach: "coaches",
  team: "teams",
  session: "training_sessions",
  match: "matches",
  tournament: "tournaments",
  news: "news",
  staff: "staff",
};

const PREFIX: Record<Entity, string> = { player: "pl", parent: "pa", coach: "co", team: "tm", session: "ts", match: "mt", tournament: "tr", news: "nw", staff: "sf" };

const TOURNAMENT_RESULTS = ["Upcoming", "Champions", "Runners-up", "Semi-final"];

/** Run a write; turn constraint violations into friendly codes. */
async function guarded(fn: () => Promise<Result>): Promise<Result> {
  try {
    return await fn();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/UNIQUE constraint failed: users\.phone/i.test(msg)) return { ok: false, errors: { phone: "phoneTaken" } };
    if (/UNIQUE constraint failed/i.test(msg)) return { ok: false, error: "duplicate" };
    if (/FOREIGN KEY constraint failed/i.test(msg)) return { ok: false, error: "invalidLink" };
    console.error("[admin action]", msg);
    return { ok: false, error: "couldNotSave" };
  }
}

/** Ids submitted for links must exist — never trust a client-supplied id. */
async function allExist(table: string, ids: string[]) {
  if (!ids.length) return true;
  const rows = await all<{ c: number }>(`SELECT count(*) c FROM ${table} WHERE id IN (SELECT value FROM json_each(?))`, JSON.stringify([...new Set(ids)]));
  return rows[0]?.c === new Set(ids).size;
}

function newsBlocks(body: string) {
  return body
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => (b.startsWith("## ") ? { type: "h2", text: b.slice(3).trim() } : b.startsWith("> ") ? { type: "quote", text: b.slice(2).trim() } : { type: "p", text: b }));
}

export async function saveRecord(entity: Entity, data: unknown, id?: string): Promise<Result> {
  const session = await requireRole("admin", "coach", "media");
  if (!(entity in SCHEMAS)) return { ok: false, error: "invalid" };
  if (!WRITERS[entity].includes(session.user.role as "admin" | "coach")) return { ok: false, error: "adminOnly" };
  // media staff write news only
  if (isMediaOnly(session) && entity !== "news") return { ok: false, error: "adminOnly" };
  // staff logins are the owner's to manage
  if (entity === "coach" && !isOwner(session)) return { ok: false, error: "adminOnly" };
  const parsed = SCHEMAS[entity].safeParse(data);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  if (id && !(await first(`SELECT 1 FROM ${TABLE[entity]} WHERE id = ?`, id))) return { ok: false, error: "notFound" };
  const l = await currentLocale();
  const isNew = !id;
  const recordId = id ?? newId(PREFIX[entity]);

  return guarded(async () => {
    switch (entity) {
      case "player":
        return savePlayer(session, parsed.data as z.infer<typeof SCHEMAS.player>, recordId, isNew, l);
      case "parent":
        return saveParent(session, parsed.data as z.infer<typeof SCHEMAS.parent>, recordId, isNew);
      case "coach":
        return saveCoach(session, parsed.data as z.infer<typeof SCHEMAS.coach>, recordId, isNew, l);
      case "team": {
        const d = parsed.data as z.infer<typeof SCHEMAS.team>;
        if (!(await allExist("coaches", [d.headCoachId]))) return { ok: false, errors: { headCoachId: "invalid" } };
        const i18n = await mergeI18n("teams", id, l, { name_i18n: d.name });
        const row = { ...i18n, age_group: d.ageGroup, head_coach_id: d.headCoachId, formation: d.formation };
        const slug = await uniqueSlug("teams", `${d.ageGroup}`, recordId, id);
        await batch([
          isNew ? insertStmt("teams", { id: recordId, slug, season: "2026/27", color: "#6b1424", sort_order: 99, ...row }) : updateStmt("teams", recordId, row),
          stmt("DELETE FROM coach_teams WHERE team_id = ? AND role = 'head'", recordId),
          stmt("INSERT INTO coach_teams (coach_id, team_id, role) VALUES (?, ?, 'head') ON CONFLICT(coach_id, team_id) DO UPDATE SET role = 'head'", d.headCoachId, recordId),
          auditStmt(session.user.id, isNew ? "create" : "update", "team", recordId, d),
        ]);
        return { ok: true, id: recordId };
      }
      case "session": {
        const d = parsed.data as z.infer<typeof SCHEMAS.session>;
        if (session.user.role === "coach" && !coachTeamIds(session).includes(d.teamId)) return { ok: false, error: "ownTeams" };
        if (!(await allExist("teams", [d.teamId]))) return { ok: false, errors: { teamId: "team" } };
        if (d.end <= d.start) return { ok: false, errors: { end: "time" } };
        const i18n = await mergeI18n("training_sessions", id, l, { location_i18n: d.location, focus_i18n: d.focus || null });
        const head = await first<{ head_coach_id: string | null }>("SELECT head_coach_id FROM teams WHERE id = ?", d.teamId);
        const row = { ...i18n, team_id: d.teamId, date: d.date, start_time: d.start, end_time: d.end, type: d.type };
        await batch([
          isNew ? insertStmt("training_sessions", { id: recordId, coach_id: session.coach?.id ?? head?.head_coach_id ?? null, status: "scheduled", ...row }) : updateStmt("training_sessions", recordId, { ...row, reminded_at: null }), // a changed time gets a fresh reminder
          auditStmt(session.user.id, isNew ? "create" : "update", "session", recordId, d),
        ]);
        return { ok: true, id: recordId };
      }
      case "match": {
        const d = parsed.data as z.infer<typeof SCHEMAS.match>;
        const team = await first<{ age_group: string }>("SELECT age_group FROM teams WHERE id = ?", d.teamId);
        if (!team) return { ok: false, errors: { teamId: "team" } };
        const i18n = await mergeI18n("matches", id, l, { opponent_i18n: d.opponent, competition_i18n: d.competition, venue_i18n: d.venue });
        const kickoff = d.date.length === 16 ? `${d.date}:00+03:00` : d.date;
        const row = { ...i18n, team_id: d.teamId, kickoff, is_home: d.home === "home", opponent_short: d.opponent.slice(0, 3).toUpperCase() };
        await batch([
          isNew
            ? insertStmt("matches", { id: recordId, slug: await uniqueSlug("matches", `${team.age_group} vs ${d.opponent} ${d.date.slice(0, 10)}`, recordId), status: "upcoming", ...row })
            : updateStmt("matches", recordId, row),
          auditStmt(session.user.id, isNew ? "create" : "update", "match", recordId, d),
        ]);
        return { ok: true, id: recordId };
      }
      case "tournament": {
        const d = parsed.data as z.infer<typeof SCHEMAS.tournament>;
        if (!(await allExist("teams", d.teamIds))) return { ok: false, errors: { teamIds: "teamsRequired" } };
        if (d.endDate < d.startDate) return { ok: false, errors: { endDate: "date" } };
        const key = TOURNAMENT_RESULTS.includes(d.result ?? "") ? d.result! : "Upcoming";
        const i18n = await mergeI18n("tournaments", id, l, { name_i18n: d.name, location_i18n: d.location, summary_i18n: d.summary || null });
        const row = {
          ...i18n,
          start_date: d.startDate,
          end_date: d.endDate,
          season: d.startDate.slice(0, 4),
          result_i18n: JSON.stringify({ en: dictionaries.en.admin.results[key] ?? key, ar: dictionaries.ar.admin.results[key] ?? key }),
          placement: TOURNAMENT_RESULTS.indexOf(key),
        };
        await batch([
          isNew ? insertStmt("tournaments", { id: recordId, slug: await uniqueSlug("tournaments", d.name, recordId), ...row }) : updateStmt("tournaments", recordId, row),
          ...relinkStmts("tournament_teams", "tournament_id", recordId, "team_id", d.teamIds),
          auditStmt(session.user.id, isNew ? "create" : "update", "tournament", recordId, d),
        ]);
        return { ok: true, id: recordId };
      }
      case "staff": {
        const d = parsed.data as z.infer<typeof SCHEMAS.staff>;
        const i18n = await mergeI18n("staff", id, l, { name_i18n: d.name, title_i18n: d.title });
        if (d.departmentId && !(await first("SELECT 1 FROM departments WHERE id = ?", d.departmentId))) return { ok: false, errors: { departmentId: "invalid" } };
        const row = { phone: d.phone, department_id: d.departmentId || null, sort_order: d.sortOrder, ...i18n };
        await batch([
          isNew ? insertStmt("staff", { id: recordId, ...row }) : updateStmt("staff", recordId, row),
          auditStmt(session.user.id, isNew ? "create" : "update", "staff", recordId, { name: d.name, title: d.title }),
        ]);
        return { ok: true, id: recordId };
      }
      case "news": {
        const d = parsed.data as z.infer<typeof SCHEMAS.news>;
        const blocks = newsBlocks(d.body);
        const words = d.body.split(/\s+/).length;
        const i18n = await mergeI18n("news", id, l, { title_i18n: d.title, excerpt_i18n: d.excerpt, body_i18n: blocks });
        const row = { ...i18n, category: d.category, read_minutes: Math.max(1, Math.round(words / 200)) };
        await batch([
          isNew
            ? insertStmt("news", {
                id: recordId,
                slug: await uniqueSlug("news", d.title, recordId),
                status: "published",
                published_at: new Date().toISOString(),
                author_i18n: JSON.stringify({ [l]: session.user.name }),
                image: "squad-photo",
                ...row,
              })
            : updateStmt("news", recordId, row),
          auditStmt(session.user.id, isNew ? "create" : "update", "news", recordId, { title: d.title }),
        ]);
        return { ok: true, id: recordId };
      }
    }
  });
}

async function savePlayer(session: Session, d: z.infer<typeof SCHEMAS.player>, id: string, isNew: boolean, l: "en" | "ar"): Promise<Result> {
  const team = await first<{ program_id: string | null }>("SELECT program_id FROM teams WHERE id = ?", d.teamId);
  if (!team) return { ok: false, errors: { teamId: "team" } };
  if (!(await allExist("coaches", d.coachIds))) return { ok: false, errors: { coachIds: "coachRequired" } };
  if (!(await allExist("parents", d.parentIds))) return { ok: false, errors: { parentIds: "invalid" } };
  const i18n = await mergeI18n("players", isNew ? undefined : id, l, { first_name_i18n: d.firstName, last_name_i18n: d.lastName });
  const row = { ...i18n, dob: d.dob, number: d.number, position: d.position, team_id: d.teamId, program_id: team.program_id, status: d.status };
  // The player's login: phone change on an existing account, or a new invited account.
  const account = isNew ? null : await first<{ user_id: string | null }>("SELECT user_id FROM players WHERE id = ?", id);
  const userId = account?.user_id ?? (d.phone ? newId("us") : null);
  const name = await mergeI18n("users", account?.user_id ?? undefined, l, { name_i18n: `${d.firstName} ${d.lastName}` });
  const userStmts = !userId
    ? []
    : account?.user_id
      ? [updateStmt("users", userId, { ...name, ...(d.phone ? { phone: d.phone } : {}) })]
      : [insertStmt("users", { id: userId, role: "player", phone: d.phone, status: "invited", ...name })];
  await batch([
    ...userStmts,
    isNew
      ? insertStmt("players", { id, slug: await uniqueSlug("players", `${d.firstName} ${d.lastName}`, id), joined_at: new Date().toISOString().slice(0, 10), foot: "Right", user_id: userId, ...row })
      : updateStmt("players", id, { ...row, user_id: userId }),
    ...relinkStmts("player_coaches", "player_id", id, "coach_id", d.coachIds, (_c, i) => ({ sort_order: i })),
    ...relinkStmts("parent_players", "player_id", id, "parent_id", d.parentIds),
    auditStmt(session.user.id, isNew ? "create" : "update", "player", id, { ...d, dob: undefined, phone: undefined }),
  ]);
  const inviteUrl = userId && !account?.user_id ? await createAuthLink(userId, "invite", session.user.id, l) : undefined;
  return { ok: true, id, inviteUrl };
}

/** Guardians are contact records only (players sign in with their own account). */
async function saveParent(session: Session, d: z.infer<typeof SCHEMAS.parent>, id: string, isNew: boolean): Promise<Result> {
  if (!(await allExist("players", d.playerIds))) return { ok: false, errors: { playerIds: "invalid" } };
  const row = { name: d.name, phone: d.phone, email: d.email || null, relationship: d.relationship };
  await batch([
    isNew ? insertStmt("parents", { id, joined_at: new Date().toISOString().slice(0, 10), ...row }) : updateStmt("parents", id, row),
    ...relinkStmts("parent_players", "parent_id", id, "player_id", d.playerIds),
    auditStmt(session.user.id, isNew ? "create" : "update", "parent", id, { name: d.name, playerIds: d.playerIds }),
  ]);
  return { ok: true, id };
}

async function saveCoach(session: Session, data: z.infer<typeof SCHEMAS.coach>, id: string, isNew: boolean, l: "en" | "ar"): Promise<Result> {
  const { password, ...d } = data;
  if ((isNew || password) && password.length < 8) return { ok: false, errors: { password: "passwordShort" } };
  if (!(await allExist("teams", d.teamIds))) return { ok: false, errors: { teamIds: "invalid" } };
  const existing = isNew ? null : await first<{ user_id: string }>("SELECT user_id FROM coaches WHERE id = ?", id);
  const hash = password ? await hashPassword(password) : null;
  const userId = existing?.user_id ?? newId("us");
  const userI18n = await mergeI18n("users", existing?.user_id, l, { name_i18n: d.name });
  const i18n = await mergeI18n("coaches", isNew ? undefined : id, l, { title_i18n: d.title, licenses_i18n: d.licenses });
  const heads = await all<{ team_id: string }>("SELECT team_id FROM coach_teams WHERE coach_id = ? AND role = 'head'", id);
  const headOf = new Set(heads.map((h) => h.team_id));
  await batch([
    isNew
      ? insertStmt("users", { id: userId, role: "coach", phone: d.phone, email: d.email || null, password_hash: hash, status: "active", ...userI18n })
      : updateStmt("users", userId, { phone: d.phone, email: d.email || null, ...userI18n }),
    // A new password from the owner replaces the old one and any pending link.
    ...(hash && !isNew
      ? [
          stmt("UPDATE users SET password_hash = ?, status = CASE WHEN status = 'invited' THEN 'active' ELSE status END WHERE id = ?", hash, userId),
          stmt("DELETE FROM auth_tokens WHERE user_id = ?", userId),
        ]
      : []),
    isNew
      ? insertStmt("coaches", { id, user_id: userId, slug: await uniqueSlug("coaches", d.name, id), years_experience: d.yearsExperience, photo: "coach-watching", sort_order: 99, ...i18n })
      : updateStmt("coaches", id, { years_experience: d.yearsExperience, ...i18n }),
    // Keep head-coach links (managed from Teams); assistant links follow the form.
    stmt("DELETE FROM coach_teams WHERE coach_id = ? AND role = 'assistant'", id),
    ...d.teamIds.filter((t) => !headOf.has(t)).map((t) => insertStmt("coach_teams", { coach_id: id, team_id: t, role: "assistant" })),
    auditStmt(session.user.id, isNew ? "create" : "update", "coach", id, { ...d, passwordSet: !!hash }),
  ]);
  if (hash && !isNew) await endAllSessions(userId);
  return { ok: true, id };
}

export async function deleteRecord(entity: Entity, id: string): Promise<Result> {
  const session = await requireRole("admin", "media");
  if (!id || !(entity in TABLE)) return { ok: false, error: "missingId" };
  if (isMediaOnly(session) && entity !== "news") return { ok: false, error: "adminOnly" };
  if (entity === "coach" && !isOwner(session)) return { ok: false, error: "adminOnly" };
  return guarded(async () => {
    // Coaches are deleted through their login account (cascades to the coaches row);
    // a player's login goes with the player.
    if (entity === "player") {
      const row = await first<{ user_id: string | null }>("SELECT user_id FROM players WHERE id = ?", id);
      if (!row) return { ok: false, error: "notFound" };
      await batch([
        stmt("DELETE FROM players WHERE id = ?", id),
        ...(row.user_id ? [stmt("DELETE FROM users WHERE id = ?", row.user_id)] : []),
        auditStmt(session.user.id, "delete", entity, id),
      ]);
      return { ok: true, id };
    }
    if (entity === "coach") {
      const row = await first<{ user_id: string }>(`SELECT user_id FROM ${TABLE[entity]} WHERE id = ?`, id);
      if (!row) return { ok: false, error: "notFound" };
      await batch([stmt("DELETE FROM users WHERE id = ?", row.user_id), auditStmt(session.user.id, "delete", entity, id)]);
      return { ok: true, id };
    }
    const res = await batch([stmt(`DELETE FROM ${TABLE[entity]} WHERE id = ?`, id), auditStmt(session.user.id, "delete", entity, id)]);
    if (!res[0]?.meta.changes) return { ok: false, error: "notFound" };
    return { ok: true, id };
  });
}

/** New one-time link for a player/coach to set (or reset) their password. */
export async function issueAccessLink(entity: "player" | "coach", id: string): Promise<Result> {
  const session = await requireRole("admin");
  if (entity === "coach" && !isOwner(session)) return { ok: false, error: "adminOnly" };
  const row = await first<{ user_id: string; password_hash: string | null; status: string }>(
    `SELECT x.user_id, u.password_hash, u.status FROM ${entity === "player" ? "players" : "coaches"} x JOIN users u ON u.id = x.user_id WHERE x.id = ?`,
    id,
  );
  if (!row) return { ok: false, error: "notFound" };
  if (row.status === "suspended") return { ok: false, error: "suspended" };
  const inviteUrl = await createAuthLink(row.user_id, row.password_hash ? "reset" : "invite", session.user.id, await currentLocale());
  return { ok: true, id, inviteUrl };
}

const attendanceSchema = z.object({
  sessionId: z.string().max(40),
  marks: z.record(z.string().max(40), z.enum(["present", "absent", "late", "excused"])),
});

export async function saveAttendance(input: unknown): Promise<Result> {
  const session = await requireRole("admin", "coach");
  const parsed = attendanceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "attendanceInvalid" };
  const ts = await first<{ id: string; team_id: string; date: string }>("SELECT id, team_id, date FROM training_sessions WHERE id = ?", parsed.data.sessionId);
  if (!ts) return { ok: false, error: "sessionNotFound" };
  if (session.user.role === "coach" && !coachTeamIds(session).includes(ts.team_id)) return { ok: false, error: "otherTeam" };
  const roster = new Set((await all<{ id: string }>("SELECT id FROM players WHERE team_id = ?", ts.team_id)).map((p) => p.id));
  const entries = Object.entries(parsed.data.marks);
  if (entries.some(([pid]) => !roster.has(pid))) return { ok: false, error: "notOnTeam" };
  return guarded(async () => {
    await batch([
      ...entries.map(([pid, status]) =>
        stmt(
          `INSERT INTO attendance (id, session_id, player_id, date, status, marked_by, marked_at) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(session_id, player_id) DO UPDATE SET status = excluded.status, marked_by = excluded.marked_by, marked_at = excluded.marked_at`,
          newId("at"),
          ts.id,
          pid,
          ts.date,
          status,
          session.user.id,
          new Date().toISOString(),
        ),
      ),
      stmt("UPDATE training_sessions SET status = 'completed' WHERE id = ? AND status = 'scheduled'", ts.id),
      auditStmt(session.user.id, "attendance", "session", ts.id, { marked: entries.length }),
    ]);
    return { ok: true, id: ts.id };
  });
}

const skillKeys = Object.values(SKILLS).flat().map((k) => k.key);
const assessmentSchema = z.object({
  playerId: z.string().max(40),
  period: z.string().trim().min(3).max(40),
  scores: z.record(z.string(), z.number().int().min(0).max(100)).refine((r) => skillKeys.every((k) => k in r), "allSkills"),
  summary: z.string().trim().min(20, "summary").max(1200),
  feedback: z.string().max(1200).optional().or(z.literal("")),
  publish: z.boolean(),
});

export async function saveAssessment(input: unknown): Promise<Result> {
  const session = await requireRole("admin", "coach");
  const parsed = assessmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const l = await currentLocale();
  const d = parsed.data;
  const [player] = await repo.players(l, { ids: [d.playerId] });
  if (!player || !canEditPlayerRecords(session, player)) return { ok: false, error: "assessOwn" };
  const coachId = session.coach?.id ?? player.coachIds[0] ?? null;
  const id = newId("as");
  const date = new Date().toISOString().slice(0, 10);
  const scores = Object.fromEntries(skillKeys.map((k) => [k, d.scores[k]]));
  const one = (v: string) => JSON.stringify({ [l]: v });
  const T = dictionaries[l].admin.autoNotify;
  return guarded(async () => {
    await batch([
      insertStmt("assessments", { id, player_id: player.id, coach_id: coachId, date, period_i18n: one(d.period), scores_json: JSON.stringify(scores), summary_i18n: one(d.summary), published: d.publish }),
      ...(d.feedback
        ? [insertStmt("coach_feedback", { id: newId("fb"), player_id: player.id, coach_id: coachId, date, context_i18n: one(d.period), body_i18n: one(d.feedback), tags_i18n: JSON.stringify({ [l]: [] }) })]
        : []),
      ...(d.publish
        ? [
            insertStmt("notifications", {
              id: newId("nt"),
              kind: "assessment",
              title_i18n: JSON.stringify({ en: dictionaries.en.admin.autoNotify.assessmentTitle, ar: dictionaries.ar.admin.autoNotify.assessmentTitle }),
              body_i18n: one(T.assessmentBody.replace("{name}", player.firstName).replace("{period}", d.period)),
              href: "/portal/development",
              audience_type: "player",
              audience_id: player.id,
              created_by: session.user.id,
            }),
          ]
        : []),
      auditStmt(session.user.id, "create", "assessment", id, { playerId: player.id, publish: d.publish }),
    ]);
    return { ok: true, id };
  });
}

const resultSchema = z.object({
  matchId: z.string().max(40),
  us: z.coerce.number().int().min(0).max(40),
  them: z.coerce.number().int().min(0).max(40),
  goals: z.array(z.object({ minute: z.coerce.number().int().min(1).max(130), scorer: z.string().trim().min(2).max(80), assist: z.string().trim().max(80).optional() })).max(40),
  playerOfTheMatch: z.string().trim().max(80).optional(),
  report: z.string().trim().max(2000).optional(),
});

export async function saveMatchResult(input: unknown): Promise<Result> {
  const session = await requireRole("admin");
  const parsed = resultSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const d = parsed.data;
  if (d.goals.length !== d.us) return { ok: false, error: "scorers", count: d.us };
  const l = await currentLocale();
  const [match] = await repo.matches(l, { id: d.matchId });
  if (!match) return { ok: false, error: "notFound" };
  const roster = await repo.players(l, { teamIds: [match.teamId] });
  const byName = new Map(roster.map((p) => [`${p.firstName} ${p.lastName}`, p.id]));
  const one = (v?: string) => (v ? JSON.stringify({ [l]: v }) : null);
  const i18n = await mergeI18n("matches", match.id, l, { report_i18n: d.report || null, potm_i18n: d.playerOfTheMatch || null });
  return guarded(async () => {
    await batch([
      updateStmt("matches", match.id, { status: "finished", score_us: d.us, score_them: d.them, ...i18n }),
      stmt("DELETE FROM match_goals WHERE match_id = ?", match.id),
      ...d.goals.map((g) =>
        insertStmt("match_goals", { id: newId("gl"), match_id: match.id, minute: g.minute, side: "home", player_id: byName.get(g.scorer) ?? null, scorer_i18n: one(g.scorer), assist_i18n: one(g.assist) }),
      ),
      auditStmt(session.user.id, "result", "match", match.id, { us: d.us, them: d.them }),
    ]);
    return { ok: true, id: match.id };
  });
}

const notificationSchema = z.object({
  title: z.string().trim().min(4, "title").max(90),
  body: z.string().trim().min(8, "message").max(500),
  kind: z.enum(["training", "match", "assessment", "feedback", "announcement", "media"]),
  audience: z.discriminatedUnion("type", [
    z.object({ type: z.literal("all") }),
    z.object({ type: z.literal("team"), teamId: z.string().min(1, "team").max(40) }),
    z.object({ type: z.literal("player"), playerId: z.string().min(1, "player").max(40) }),
  ]),
});

const HREF: Record<string, string> = { training: "/portal/schedule", match: "/portal/matches", assessment: "/portal/development", feedback: "/portal/feedback", media: "/portal/media", announcement: "/portal" };

export async function sendNotification(input: unknown): Promise<Result & { recipients?: number }> {
  const session = await requireRole("admin");
  const parsed = notificationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const a = parsed.data.audience;
  const target = a.type === "team" ? a.teamId : a.type === "player" ? a.playerId : null;
  if (a.type !== "all" && !(await first(`SELECT 1 FROM ${a.type === "team" ? "teams" : "players"} WHERE id = ?`, target))) return { ok: false, errors: { audience: a.type } };
  const users = await all<{ user_id: string }>(
    `SELECT p.user_id FROM players p WHERE p.user_id IS NOT NULL
     AND (? = 'all' OR (? = 'team' AND p.team_id = ?) OR (? = 'player' AND p.id = ?))`,
    a.type, a.type, target, a.type, target,
  );
  const l = await currentLocale();
  const id = newId("nt");
  return guarded(async () => {
    await batch([
      insertStmt("notifications", {
        id,
        kind: parsed.data.kind,
        title_i18n: JSON.stringify({ [l]: parsed.data.title }),
        body_i18n: JSON.stringify({ [l]: parsed.data.body }),
        href: HREF[parsed.data.kind],
        audience_type: a.type,
        audience_id: target,
        created_by: session.user.id,
      }),
      auditStmt(session.user.id, "send", "notification", id, { audience: a }),
    ]);
    // Also to the phones of players who turned notifications on (the text is in the language it was written in).
    const e = await env();
    const href = HREF[parsed.data.kind];
    await pushToUsers(e.DB, vapidFrom(e), users.map((u) => u.user_id), (pl) => ({
      title: parsed.data.title,
      body: parsed.data.body,
      url: pl === "en" ? `/en${href}` : href,
      tag: id,
      lang: l,
      dir: l === "ar" ? "rtl" : "ltr",
    })).catch((err) => console.error("[push]", err));
    return { ok: true, id, recipients: users.length };
  });
}

export async function updateApplication(id: string, status: string): Promise<Result> {
  const session = await requireRole("admin");
  const ok = z.enum(["new", "contacted", "declined"]).safeParse(status);
  if (!ok.success) return { ok: false, error: "statusInvalid" };
  const res = await run("UPDATE registration_applications SET status = ? WHERE id = ? AND player_id IS NULL", ok.data, id);
  if (!res.meta.changes) return { ok: false, error: "notFound" };
  await (await auditStmt(session.user.id, "status", "application", id, { status: ok.data })).run();
  return { ok: true, id };
}

const approveSchema = z.object({
  teamId: s.id,
  number: z.union([z.literal(""), z.coerce.number().int().min(1, "number").max(99, "number")]).optional(),
});

const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

/**
 * Accept a player sign-up: creates the player record, their login (with the password
 * they chose), and the guardian contact (re-used for siblings with the same phone).
 */
export async function approveApplication(id: string, input: unknown): Promise<Result & { slug?: string }> {
  const session = await requireRole("admin");
  const parsed = approveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const app = await first<Record<string, string | number | null>>("SELECT * FROM registration_applications WHERE id = ? AND player_id IS NULL", id);
  if (!app) return { ok: false, error: "notFound" };
  const team = await first<{ id: string; program_id: string | null }>("SELECT id, program_id FROM teams WHERE id = ?", parsed.data.teamId);
  if (!team) return { ok: false, errors: { teamId: "team" } };
  if (await first("SELECT 1 FROM users WHERE phone = ?", app.phone)) return { ok: false, error: "phoneTaken" };
  const taken = new Set((await all<{ number: number }>("SELECT number FROM players WHERE team_id = ? AND number IS NOT NULL", team.id)).map((r) => r.number));
  const number = parsed.data.number || Array.from({ length: 99 }, (_, i) => i + 1).find((n) => !taken.has(n)) || null;
  if (parsed.data.number && taken.has(parsed.data.number)) return { ok: false, errors: { number: "numberTaken" } };

  const loc = app.locale === "en" ? "en" : "ar";
  const one = (v: unknown) => JSON.stringify({ [loc]: String(v ?? "") });
  const first_ = String(app.child_first);
  const last = String(app.child_last);
  const userId = newId("us");
  const playerId = newId("pl");
  const today = new Date().toISOString().slice(0, 10);
  const guardian = await first<{ id: string }>("SELECT id FROM parents WHERE phone = ?", app.parent_phone);
  const guardianId = guardian?.id ?? newId("pa");
  const coaches = await all<{ coach_id: string }>("SELECT coach_id FROM coach_teams WHERE team_id = ? ORDER BY role = 'head' DESC", team.id);
  return guarded(async () => {
    await batch([
      insertStmt("users", { id: userId, role: "player", phone: String(app.phone), password_hash: app.password_hash as string | null, name_i18n: one(`${first_} ${last}`), status: app.password_hash ? "active" : "invited" }),
      insertStmt("players", {
        id: playerId,
        slug: await uniqueSlug("players", `${first_} ${last}`, playerId),
        first_name_i18n: one(first_),
        last_name_i18n: one(last),
        dob: String(app.child_dob),
        number,
        position: POSITIONS.includes(String(app.position)) ? String(app.position) : "Midfielder",
        foot: "Right",
        team_id: team.id,
        program_id: team.program_id ?? (app.program_id as string | null),
        status: "active",
        medical_notes: app.medical as string | null,
        joined_at: today,
        user_id: userId,
      }),
      ...(guardian
        ? []
        : [insertStmt("parents", { id: guardianId, name: String(app.parent_name), phone: String(app.parent_phone), email: app.parent_email as string | null, relationship: String(app.relationship ?? "Guardian"), joined_at: today })]),
      insertStmt("parent_players", { parent_id: guardianId, player_id: playerId }),
      ...coaches.map((c, i) => insertStmt("player_coaches", { player_id: playerId, coach_id: c.coach_id, sort_order: i })),
      stmt("UPDATE registration_applications SET status = 'accepted', player_id = ?, password_hash = NULL WHERE id = ?", playerId, id),
      auditStmt(session.user.id, "approve", "application", id, { playerId, teamId: team.id }),
    ]);
    const slug = (await first<{ slug: string }>("SELECT slug FROM players WHERE id = ?", playerId))?.slug;
    return { ok: true, id: playerId, slug };
  });
}

/** Remove a media item and its stored file. */
export async function deleteMedia(id: string): Promise<Result> {
  const session = await requireRole("admin", "media");
  const row = await first<{ r2_key: string | null; visibility: string }>("SELECT r2_key, visibility FROM media WHERE id = ?", id);
  if (!row) return { ok: false, error: "notFound" };
  await batch([stmt("DELETE FROM media WHERE id = ?", id), auditStmt(session.user.id, "delete", "media", id)]);
  if (row.r2_key) {
    const e = await env();
    await (row.visibility === "public" ? e.MEDIA_PUBLIC : e.MEDIA_PRIVATE).delete(row.r2_key);
  }
  return { ok: true, id };
}


/**
 * Switch an item between the public gallery and private (player-linked) media.
 * Uploaded files physically move between the public and private buckets.
 */
export async function setMediaVisibility(id: string, visibility: "public" | "private"): Promise<Result> {
  const session = await requireRole("admin", "media");
  if (visibility !== "public" && visibility !== "private") return { ok: false, error: "invalid" };
  const row = await first<{ r2_key: string | null; visibility: string; team_id: string | null; links: number }>(
    "SELECT r2_key, visibility, team_id, (SELECT count(*) FROM media_players WHERE media_id = media.id) links FROM media WHERE id = ?",
    id,
  );
  if (!row) return { ok: false, error: "notFound" };
  if (row.visibility === visibility) return { ok: true, id };
  if (visibility === "private" && !row.links && !row.team_id) return { ok: false, error: "privateLink" };
  if (row.r2_key) {
    const e = await env();
    const [from, to] = row.visibility === "public" ? [e.MEDIA_PUBLIC, e.MEDIA_PRIVATE] : [e.MEDIA_PRIVATE, e.MEDIA_PUBLIC];
    const obj = await from.get(row.r2_key);
    if (!obj) return { ok: false, error: "notFound" };
    await to.put(row.r2_key, await sizedBody(obj.body, obj.size, () => obj.arrayBuffer()), { httpMetadata: obj.httpMetadata, customMetadata: obj.customMetadata });
    await from.delete(row.r2_key);
  }
  await batch([stmt("UPDATE media SET visibility = ? WHERE id = ?", visibility, id), auditStmt(session.user.id, "visibility", "media", id, { visibility })]);
  return { ok: true, id };
}

export async function setMessageStatus(id: string, status: "new" | "handled"): Promise<Result> {
  const session = await requireRole("admin");
  if (status !== "new" && status !== "handled") return { ok: false, error: "statusInvalid" };
  const res = await run("UPDATE contact_messages SET status = ? WHERE id = ?", status, id);
  if (!res.meta.changes) return { ok: false, error: "notFound" };
  await (await auditStmt(session.user.id, "status", "message", id, { status })).run();
  return { ok: true, id };
}

export async function deleteMessage(id: string): Promise<Result> {
  const session = await requireRole("admin");
  const res = await batch([stmt("DELETE FROM contact_messages WHERE id = ?", id), auditStmt(session.user.id, "delete", "message", id)]);
  if (!res[0]?.meta.changes) return { ok: false, error: "notFound" };
  return { ok: true, id };
}

export async function setLeadStatus(id: string, status: string): Promise<Result> {
  const session = await requireRole("admin");
  const ok = z.enum(["new", "contacted", "approved", "closed"]).safeParse(status);
  if (!ok.success) return { ok: false, error: "statusInvalid" };
  // a booking that already became an account stays "registered"
  const res = await run("UPDATE leads SET status = ? WHERE id = ? AND status != 'registered'", ok.data, id);
  if (!res.meta.changes) return { ok: false, error: "notFound" };
  await (await auditStmt(session.user.id, "status", "lead", id, { status: ok.data })).run();
  return { ok: true, id };
}

export async function deleteLead(id: string): Promise<Result> {
  const session = await requireRole("admin");
  const res = await batch([stmt("DELETE FROM leads WHERE id = ?", id), auditStmt(session.user.id, "delete", "lead", id)]);
  if (!res[0]?.meta.changes) return { ok: false, error: "notFound" };
  return { ok: true, id };
}
