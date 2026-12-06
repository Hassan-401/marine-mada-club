import "server-only";
import type { Locale } from "@/i18n/config";
import type {
  Assessment, AttendanceRecord, CalendarEvent, Coach, CoachFeedback, DevelopmentGoal, JourneyEvent, Match, MatchGoal, MediaItem,
  Milestone, NewsArticle, Notification, Parent, Payment, Expense, Player, Program, RegistrationApplication, Team, TrainingSession, Tournament, Trophy, User,
} from "@/types/domain";
import { all, first, inList } from "./db";
import { parseJson, picker } from "./i18n";
import { fileUrl } from "./images";

/**
 * Read side of the data layer: SQL rows → domain objects in one language.
 * No authorization happens here — callers (src/services) scope every query
 * to what the signed-in user may see.
 */

type Row = Record<string, unknown>;
const s = (v: unknown) => (v === null || v === undefined ? undefined : String(v));
const n = (v: unknown) => Number(v ?? 0);

/** Group a two-column link table into a map: key → [values]. */
function groupLinks(rows: Row[], key: string, value: string) {
  const m = new Map<string, string[]>();
  for (const r of rows) {
    const k = String(r[key]);
    const list = m.get(k) ?? m.set(k, []).get(k)!;
    list.push(String(r[value]));
  }
  return m;
}

/* ── People ───────────────────────────────────────────────────── */

export function mapUser(r: Row, l: Locale): User {
  const p = picker(l);
  return {
    id: String(r.id), role: r.role as User["role"], adminLevel: r.role === "admin" ? (r.admin_level === "owner" ? "owner" : r.admin_scope === "media" ? "media" : "office") : undefined, email: s(r.email), name: p.req(r.name_i18n), phone: String(r.phone),
    avatar: fileUrl("avatar", String(r.id), s(r.avatar_key)), status: r.status as User["status"], createdAt: String(r.created_at), lastLoginAt: s(r.last_login_at),
  };
}

export async function userById(id: string, l: Locale) {
  const r = await first("SELECT * FROM users WHERE id = ?", id);
  return r ? mapUser(r, l) : null;
}

function mapParent(r: Row, playerIds: string[]): Parent {
  return {
    id: String(r.id), name: String(r.name), email: s(r.email), phone: String(r.phone),
    relationship: r.relationship as Parent["relationship"], playerIds, joinedAt: String(r.joined_at),
  };
}

/** Guardians (contact records; names are stored as typed). */
export async function parents(opts: { ids?: string[] } = {}) {
  const rows = opts.ids
    ? await all("SELECT * FROM parents WHERE id IN (SELECT value FROM json_each(?)) ORDER BY joined_at", inList(opts.ids))
    : await all("SELECT * FROM parents ORDER BY joined_at");
  if (!rows.length) return [];
  const links = groupLinks(
    await all("SELECT parent_id, player_id FROM parent_players WHERE parent_id IN (SELECT value FROM json_each(?))", inList(rows.map((r) => String(r.id)))),
    "parent_id",
    "player_id",
  );
  return rows.map((r) => mapParent(r, links.get(String(r.id)) ?? []));
}

const COACH_SQL = `SELECT c.*, u.name_i18n, u.email, u.phone, u.avatar_key FROM coaches c JOIN users u ON u.id = c.user_id`;

function mapCoach(r: Row, l: Locale, teamIds: string[]): Coach & { email: string; phone: string } {
  const p = picker(l);
  return {
    id: String(r.id), slug: String(r.slug), userId: String(r.user_id), name: p.req(r.name_i18n), title: p.req(r.title_i18n), photo: s(r.photo) ?? "",
    avatar: fileUrl("avatar", String(r.user_id), s(r.avatar_key)),
    licenses: p.list(r.licenses_i18n), yearsExperience: n(r.years_experience), specialties: p.list(r.specialties_i18n), teamIds,
    bio: p.req(r.bio_i18n), quote: p.req(r.quote_i18n), nationality: p.req(r.nationality_i18n), email: s(r.email) ?? "", phone: String(r.phone),
  };
}

export async function coaches(l: Locale, opts: { publicOnly?: boolean; userId?: string } = {}) {
  const where = opts.userId ? " WHERE c.user_id = ?" : opts.publicOnly ? " WHERE c.is_public = 1" : "";
  const rows = await all(`${COACH_SQL}${where} ORDER BY c.sort_order, u.created_at`, ...(opts.userId ? [opts.userId] : []));
  const links = groupLinks(await all("SELECT ct.coach_id, ct.team_id FROM coach_teams ct JOIN teams t ON t.id = ct.team_id ORDER BY t.sort_order"), "coach_id", "team_id");
  return rows.map((r) => mapCoach(r, l, links.get(String(r.id)) ?? []));
}

/* ── Structure ────────────────────────────────────────────────── */

export async function programs(l: Locale, slug?: string): Promise<Program[]> {
  const rows = await all(`SELECT * FROM programs${slug ? " WHERE slug = ?" : ""} ORDER BY sort_order`, ...(slug ? [slug] : []));
  const links = groupLinks(await all("SELECT program_id, coach_id FROM program_coaches ORDER BY sort_order"), "program_id", "coach_id");
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), name: p.req(r.name_i18n), ages: p.req(r.ages_i18n), category: p.opt(r.category_i18n), minAge: n(r.min_age), maxAge: n(r.max_age),
    tagline: p.req(r.tagline_i18n), summary: p.req(r.summary_i18n), description: p.req(r.description_i18n), sessionsPerWeek: n(r.sessions_per_week),
    sessionMinutes: n(r.session_minutes), squadSize: p.req(r.squad_size_i18n), monthlyFee: n(r.monthly_fee), currency: String(r.currency),
    objectives: p.list(r.objectives_i18n), schedule: p.list<Program["schedule"][number]>(r.schedule_i18n), coachIds: links.get(String(r.id)) ?? [],
    image: s(r.image) ?? "", gallery: parseJson<string[]>(r.gallery_json, []), video: s(r.video), color: s(r.color) ?? "",
  }));
}

export async function teams(l: Locale, opts: { slug?: string } = {}): Promise<Team[]> {
  const rows = await all(`SELECT * FROM teams${opts.slug ? " WHERE slug = ?" : ""} ORDER BY sort_order`, ...(opts.slug ? [opts.slug] : []));
  const assistants = groupLinks(await all("SELECT team_id, coach_id FROM coach_teams WHERE role = 'assistant'"), "team_id", "coach_id");
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), name: p.req(r.name_i18n), ageGroup: r.age_group as Team["ageGroup"], headCoachId: s(r.head_coach_id) ?? "",
    assistantCoachIds: assistants.get(String(r.id)) ?? [], programId: s(r.program_id) ?? "", formation: s(r.formation) ?? "", color: s(r.color) ?? "",
    season: String(r.season),
  }));
}

export type PlayerFilter = { ids?: string[]; teamIds?: string[]; slug?: string; status?: Player["status"]; userId?: string };

export async function players(l: Locale, f: PlayerFilter = {}): Promise<Player[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (f.ids) {
    where.push("id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.ids));
  }
  if (f.teamIds) {
    where.push("team_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.teamIds));
  }
  if (f.slug) {
    where.push("slug = ?");
    args.push(f.slug);
  }
  if (f.status) {
    where.push("status = ?");
    args.push(f.status);
  }
  if (f.userId) {
    where.push("user_id = ?");
    args.push(f.userId);
  }
  const rows = await all(`SELECT *, (SELECT avatar_key FROM users u WHERE u.id = players.user_id) avatar_key FROM players${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY number`, ...args);
  if (!rows.length) return [];
  const ids = inList(rows.map((r) => String(r.id)));
  const [coachLinks, parentLinks] = await Promise.all([
    all("SELECT player_id, coach_id FROM player_coaches WHERE player_id IN (SELECT value FROM json_each(?)) ORDER BY sort_order", ids),
    all("SELECT player_id, parent_id FROM parent_players WHERE player_id IN (SELECT value FROM json_each(?))", ids),
  ]);
  const cl = groupLinks(coachLinks, "player_id", "coach_id");
  const pl = groupLinks(parentLinks, "player_id", "parent_id");
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), firstName: p.req(r.first_name_i18n), lastName: p.req(r.last_name_i18n), dob: String(r.dob),
    number: n(r.number), position: r.position as Player["position"], role: p.req(r.role_i18n), foot: (s(r.foot) ?? "Right") as Player["foot"],
    teamId: s(r.team_id) ?? "", coachIds: cl.get(String(r.id)) ?? [], parentIds: pl.get(String(r.id)) ?? [], programId: s(r.program_id) ?? "",
    joinedAt: String(r.joined_at), photo: s(r.photo), avatar: r.user_id ? fileUrl("avatar", String(r.user_id), s(r.avatar_key)) : undefined, status: r.status as Player["status"], medicalNotes: s(r.medical_notes),
    userId: s(r.user_id), monthlyFee: r.monthly_fee === null || r.monthly_fee === undefined ? undefined : n(r.monthly_fee),
  }));
}

/** Sign-in accounts of players (staff screens): player id → phone + status. */
export async function playerAccounts(playerIds?: string[]) {
  const rows = await all<{ player_id: string; user_id: string; phone: string; status: User["status"]; last_login_at: string | null }>(
    `SELECT p.id player_id, u.id user_id, u.phone, u.status, u.last_login_at FROM players p JOIN users u ON u.id = p.user_id${playerIds ? " WHERE p.id IN (SELECT value FROM json_each(?))" : ""}`,
    ...(playerIds ? [inList(playerIds)] : []),
  );
  return new Map(rows.map((r) => [r.player_id, { userId: r.user_id, phone: r.phone, status: r.status, lastLoginAt: r.last_login_at ?? undefined }]));
}

/* ── Training ─────────────────────────────────────────────────── */

export type SessionFilter = { teamIds?: string[]; from?: string; to?: string; status?: TrainingSession["status"]; id?: string; limit?: number };

export async function sessions(l: Locale, f: SessionFilter = {}): Promise<TrainingSession[]> {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (f.id) {
    where.push("id = ?");
    args.push(f.id);
  }
  if (f.teamIds) {
    where.push("team_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.teamIds));
  }
  if (f.from) {
    where.push("date >= ?");
    args.push(f.from);
  }
  if (f.to) {
    where.push("date <= ?");
    args.push(f.to);
  }
  if (f.status) {
    where.push("status = ?");
    args.push(f.status);
  }
  const limit = f.limit ? ` LIMIT ${Math.max(1, Math.floor(f.limit))}` : "";
  const rows = await all(`SELECT * FROM training_sessions${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY date, start_time${limit}`, ...args);
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), teamId: String(r.team_id), coachId: s(r.coach_id) ?? "", date: String(r.date), start: String(r.start_time), end: String(r.end_time),
    location: p.req(r.location_i18n), type: r.type as TrainingSession["type"], focus: p.req(r.focus_i18n), status: r.status as TrainingSession["status"],
  }));
}

export type AttendanceFilter = { playerIds?: string[]; sessionIds?: string[]; from?: string; to?: string };

export async function attendance(l: Locale, f: AttendanceFilter): Promise<AttendanceRecord[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (f.playerIds) {
    where.push("player_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.playerIds));
  }
  if (f.sessionIds) {
    where.push("session_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.sessionIds));
  }
  if (f.from) {
    where.push("date >= ?");
    args.push(f.from);
  }
  if (f.to) {
    where.push("date <= ?");
    args.push(f.to);
  }
  const rows = await all(`SELECT * FROM attendance${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY date DESC`, ...args);
  const p = picker(l);
  return rows.map((r) => ({ id: String(r.id), sessionId: String(r.session_id), playerId: String(r.player_id), date: String(r.date), status: r.status as AttendanceRecord["status"], note: p.opt(r.note_i18n) }));
}

/* ── Development ──────────────────────────────────────────────── */

export async function assessments(l: Locale, f: { playerIds: string[]; publishedOnly?: boolean }): Promise<Assessment[]> {
  const rows = await all(
    `SELECT * FROM assessments WHERE player_id IN (SELECT value FROM json_each(?))${f.publishedOnly ? " AND published = 1" : ""} ORDER BY date`,
    inList(f.playerIds),
  );
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), playerId: String(r.player_id), coachId: s(r.coach_id) ?? "", date: String(r.date), period: p.req(r.period_i18n),
    scores: parseJson<Record<string, number>>(r.scores_json, {}), summary: p.req(r.summary_i18n), published: !!r.published,
  }));
}

export async function goals(l: Locale, playerIds: string[]): Promise<DevelopmentGoal[]> {
  const rows = await all("SELECT * FROM development_goals WHERE player_id IN (SELECT value FROM json_each(?)) ORDER BY target", inList(playerIds));
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), playerId: String(r.player_id), title: p.req(r.title_i18n), category: r.category as DevelopmentGoal["category"], progress: n(r.progress),
    target: s(r.target) ?? "", createdBy: s(r.created_by) ?? "", status: r.status as DevelopmentGoal["status"],
  }));
}

export async function feedback(l: Locale, playerIds: string[]): Promise<CoachFeedback[]> {
  const rows = await all("SELECT * FROM coach_feedback WHERE player_id IN (SELECT value FROM json_each(?)) ORDER BY date DESC", inList(playerIds));
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), playerId: String(r.player_id), coachId: s(r.coach_id) ?? "", date: String(r.date), context: p.req(r.context_i18n), body: p.req(r.body_i18n), tags: p.list(r.tags_i18n),
  }));
}

export async function milestones(l: Locale, playerIds: string[]): Promise<Milestone[]> {
  const rows = await all("SELECT * FROM player_milestones WHERE player_id IN (SELECT value FROM json_each(?)) ORDER BY date DESC", inList(playerIds));
  const p = picker(l);
  return rows.map((r) => ({ id: String(r.id), playerId: String(r.player_id), kind: r.kind as Milestone["kind"], title: p.req(r.title_i18n), description: p.req(r.description_i18n), date: String(r.date) }));
}

export async function journey(l: Locale, playerId: string): Promise<JourneyEvent[]> {
  const rows = await all("SELECT * FROM journey_events WHERE player_id = ? ORDER BY date", playerId);
  const p = picker(l);
  return rows.map((r) => ({ date: String(r.date), title: p.req(r.title_i18n), detail: p.req(r.detail_i18n) }));
}

/* ── Competition ──────────────────────────────────────────────── */

export type MatchFilter = { teamIds?: string[]; slug?: string; id?: string; status?: Match["status"] };

export async function matches(l: Locale, f: MatchFilter = {}): Promise<Match[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (f.teamIds) {
    where.push("team_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.teamIds));
  }
  if (f.slug) {
    where.push("slug = ?");
    args.push(f.slug);
  }
  if (f.id) {
    where.push("id = ?");
    args.push(f.id);
  }
  if (f.status) {
    where.push("status = ?");
    args.push(f.status);
  }
  const rows = await all(`SELECT * FROM matches${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY kickoff`, ...args);
  if (!rows.length) return [];
  const goalRows = await all("SELECT * FROM match_goals WHERE match_id IN (SELECT value FROM json_each(?)) ORDER BY minute", inList(rows.map((r) => String(r.id))));
  const p = picker(l);
  const goalsBy = new Map<string, MatchGoal[]>();
  for (const g of goalRows) {
    const list = goalsBy.get(String(g.match_id)) ?? goalsBy.set(String(g.match_id), []).get(String(g.match_id))!;
    list.push({ minute: n(g.minute), playerId: s(g.player_id), scorer: p.req(g.scorer_i18n), assist: p.opt(g.assist_i18n), side: g.side as MatchGoal["side"] });
  }
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), teamId: String(r.team_id), opponent: p.req(r.opponent_i18n), opponentShort: s(r.opponent_short) ?? "",
    competition: p.req(r.competition_i18n), tournamentId: s(r.tournament_id), date: String(r.kickoff), venue: p.req(r.venue_i18n), home: !!r.is_home,
    status: r.status as Match["status"], score: r.score_us === null || r.score_us === undefined ? undefined : { us: n(r.score_us), them: n(r.score_them) },
    goals: goalsBy.get(String(r.id)) ?? [], playerOfTheMatch: p.opt(r.potm_i18n), report: p.opt(r.report_i18n),
    stats: parseJson<Match["stats"]>(r.stats_json, undefined), media: parseJson<string[]>(r.media_json, []), highlight: s(r.highlight),
  }));
}

export async function tournaments(l: Locale): Promise<Tournament[]> {
  const rows = await all("SELECT * FROM tournaments ORDER BY start_date DESC");
  const links = groupLinks(await all("SELECT tournament_id, team_id FROM tournament_teams"), "tournament_id", "team_id");
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), name: p.req(r.name_i18n), season: s(r.season) ?? "", startDate: String(r.start_date), endDate: String(r.end_date),
    location: p.req(r.location_i18n), teamIds: links.get(String(r.id)) ?? [], result: p.req(r.result_i18n), placement: n(r.placement), summary: p.req(r.summary_i18n),
    image: s(r.image) ?? "",
  }));
}

export async function trophies(l: Locale): Promise<Trophy[]> {
  const rows = await all("SELECT * FROM trophies ORDER BY sort_order, year DESC");
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), title: p.req(r.title_i18n), subtitle: p.req(r.subtitle_i18n), year: n(r.year), kind: r.kind as Trophy["kind"], teamId: s(r.team_id), tournamentId: s(r.tournament_id),
  }));
}

/* ── Media ────────────────────────────────────────────────────── */

export type MediaFilter = { visibility?: MediaItem["visibility"]; playerIds?: string[]; teamIds?: string[]; id?: string };

export async function media(l: Locale, f: MediaFilter = {}): Promise<(MediaItem & { r2Key?: string; mime?: string })[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (f.id) {
    where.push("m.id = ?");
    args.push(f.id);
  }
  if (f.visibility) {
    where.push("m.visibility = ?");
    args.push(f.visibility);
  }
  if (f.playerIds) {
    where.push("m.id IN (SELECT media_id FROM media_players WHERE player_id IN (SELECT value FROM json_each(?)))");
    args.push(inList(f.playerIds));
  }
  if (f.teamIds) {
    where.push("m.team_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.teamIds));
  }
  const rows = await all(`SELECT m.* FROM media m${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY m.date DESC, m.created_at DESC`, ...args);
  if (!rows.length) return [];
  const links = groupLinks(await all("SELECT media_id, player_id FROM media_players WHERE media_id IN (SELECT value FROM json_each(?))", inList(rows.map((r) => String(r.id)))), "media_id", "player_id");
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), type: r.type as MediaItem["type"], src: s(r.src) ?? "", url: r.r2_key ? `/api/media/${r.id}` : undefined, title: p.req(r.title_i18n),
    category: r.category as MediaItem["category"], visibility: r.visibility as MediaItem["visibility"], playerIds: links.get(String(r.id)) ?? [],
    teamId: s(r.team_id), matchId: s(r.match_id), date: String(r.date), orientation: r.orientation as MediaItem["orientation"], r2Key: s(r.r2_key), mime: s(r.mime),
  }));
}

/* ── Communication ────────────────────────────────────────────── */

export async function notifications(l: Locale, f: { playerIds?: string[]; teamIds?: string[]; userId?: string; limit?: number } = {}): Promise<Notification[]> {
  const scoped = f.playerIds || f.teamIds;
  const rows = scoped
    ? await all(
        `SELECT * FROM notifications WHERE audience_type = 'all'
           OR (audience_type = 'team' AND audience_id IN (SELECT value FROM json_each(?)))
           OR (audience_type = 'player' AND audience_id IN (SELECT value FROM json_each(?)))
         ORDER BY created_at DESC`,
        inList(f.teamIds ?? []),
        inList(f.playerIds ?? []),
      )
    : await all(`SELECT * FROM notifications ORDER BY created_at DESC${f.limit ? ` LIMIT ${Math.floor(f.limit)}` : ""}`);
  const reads = f.userId
    ? new Set((await all<{ notification_id: string }>("SELECT notification_id FROM notification_reads WHERE user_id = ?", f.userId)).map((r) => r.notification_id))
    : new Set<string>();
  const p = picker(l);
  return rows.map((r) => {
    const type = r.audience_type as "all" | "team" | "player";
    return {
      id: String(r.id), kind: r.kind as Notification["kind"], title: p.req(r.title_i18n), body: p.req(r.body_i18n), createdAt: String(r.created_at),
      audience: type === "all" ? { type } : type === "team" ? { type, teamId: String(r.audience_id) } : { type, playerId: String(r.audience_id) },
      readBy: f.userId && reads.has(String(r.id)) ? [f.userId] : [], href: s(r.href),
    };
  });
}

export async function calendarEvents(l: Locale, f: { from: string; teamIds: string[] }): Promise<CalendarEvent[]> {
  const rows = await all(
    "SELECT * FROM calendar_events WHERE ends_at >= ? AND (team_id IS NULL OR team_id IN (SELECT value FROM json_each(?))) ORDER BY starts_at",
    f.from,
    inList(f.teamIds),
  );
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), kind: r.kind as CalendarEvent["kind"], title: p.req(r.title_i18n), start: String(r.starts_at), end: String(r.ends_at),
    location: p.opt(r.location_i18n), detail: p.opt(r.detail_i18n), teamId: s(r.team_id),
  }));
}

export async function holidays(from: string, to: string) {
  const rows = await all<{ starts_at: string }>("SELECT starts_at FROM calendar_events WHERE kind = 'holiday' AND starts_at <= ? AND ends_at >= ?", to + "T23:59", from);
  return new Set(rows.map((r) => r.starts_at.slice(0, 10)));
}

/* ── Public content ───────────────────────────────────────────── */

export async function news(l: Locale, f: { slug?: string; includeDrafts?: boolean } = {}): Promise<(NewsArticle & { status: "draft" | "published" })[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (!f.includeDrafts) where.push("status = 'published'");
  if (f.slug) {
    where.push("slug = ?");
    args.push(f.slug);
  }
  const rows = await all(`SELECT * FROM news${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY published_at DESC`, ...args);
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), slug: String(r.slug), title: p.req(r.title_i18n), excerpt: p.req(r.excerpt_i18n), category: r.category as NewsArticle["category"],
    date: String(r.published_at).slice(0, 10), author: p.req(r.author_i18n), image: s(r.image) ?? "", readMinutes: n(r.read_minutes),
    body: p.list<NewsArticle["body"][number]>(r.body_i18n), featured: !!r.featured, status: r.status as "draft" | "published",
  }));
}

export async function registrations(f: { status?: RegistrationApplication["status"] } = {}): Promise<RegistrationApplication[]> {
  const rows = await all(`SELECT * FROM registration_applications${f.status ? " WHERE status = ?" : ""} ORDER BY created_at DESC`, ...(f.status ? [f.status] : []));
  return rows.map((r) => ({
    id: String(r.id), createdAt: String(r.created_at), status: r.status as RegistrationApplication["status"], phone: String(r.phone), playerId: s(r.player_id),
    parent: { name: String(r.parent_name), email: s(r.parent_email), phone: String(r.parent_phone), relationship: s(r.relationship) ?? "" },
    child: { firstName: String(r.child_first), lastName: String(r.child_last), dob: String(r.child_dob), position: s(r.position), experience: s(r.experience), club: s(r.club), medical: s(r.medical) },
    programId: s(r.program_id) ?? "", preferredSlot: s(r.preferred_slot), notes: s(r.notes),
  }));
}

export async function countNewApplications() {
  return n((await first<{ c: number }>("SELECT count(*) c FROM registration_applications WHERE status = 'new'"))?.c);
}

/* ── Aggregates (staff dashboards) ────────────────────────────── */

/** Attendance rate (present + late over all marks) per player. */
export async function attendanceRates(playerIds: string[], from?: string) {
  const rows = await all<{ player_id: string; ok: number; total: number }>(
    `SELECT player_id, sum(status IN ('present','late')) ok, count(*) total FROM attendance
     WHERE player_id IN (SELECT value FROM json_each(?))${from ? " AND date >= ?" : ""} GROUP BY player_id`,
    inList(playerIds),
    ...(from ? [from] : []),
  );
  return new Map(rows.map((r) => [r.player_id, r.total ? Math.round((r.ok / r.total) * 100) : 0]));
}

/** Attendance rate per month (YYYY-MM) across a set of players. */
export async function attendanceByMonthRate(playerIds: string[], from: string) {
  const rows = await all<{ m: string; ok: number; total: number }>(
    `SELECT substr(date, 1, 7) m, sum(status IN ('present','late')) ok, count(*) total FROM attendance
     WHERE player_id IN (SELECT value FROM json_each(?)) AND date >= ? GROUP BY m`,
    inList(playerIds),
    from,
  );
  return new Map(rows.map((r) => [r.m, r.total ? Math.round((r.ok / r.total) * 100) : 0]));
}

/** Latest assessment for each player (any publish state). */
export async function latestAssessments(l: Locale, playerIds: string[]) {
  const rows = await all(
    `SELECT a.* FROM assessments a WHERE a.player_id IN (SELECT value FROM json_each(?))
     AND a.date = (SELECT max(b.date) FROM assessments b WHERE b.player_id = a.player_id)`,
    inList(playerIds),
  );
  const p = picker(l);
  return new Map(
    rows.map((r) => [
      String(r.player_id),
      { id: String(r.id), playerId: String(r.player_id), coachId: s(r.coach_id) ?? "", date: String(r.date), period: p.req(r.period_i18n), scores: parseJson<Record<string, number>>(r.scores_json, {}), summary: p.req(r.summary_i18n), published: !!r.published } as Assessment,
    ]),
  );
}

export async function recentAssessments(l: Locale, playerIds: string[], limit: number) {
  const rows = await all(`SELECT * FROM assessments WHERE player_id IN (SELECT value FROM json_each(?)) ORDER BY date DESC, created_at DESC LIMIT ${Math.floor(limit)}`, inList(playerIds));
  const p = picker(l);
  return rows.map((r) => ({ id: String(r.id), playerId: String(r.player_id), coachId: s(r.coach_id) ?? "", date: String(r.date), period: p.req(r.period_i18n), scores: parseJson<Record<string, number>>(r.scores_json, {}), summary: p.req(r.summary_i18n), published: !!r.published }) as Assessment);
}

export async function countPendingAssessments(playerIds: string[], since: string) {
  const r = await first<{ c: number }>(
    `SELECT count(*) c FROM json_each(?) j WHERE NOT EXISTS (SELECT 1 FROM assessments a WHERE a.player_id = j.value AND a.date >= ?)`,
    inList(playerIds),
    since,
  );
  return n(r?.c);
}

export async function teamCounts() {
  const rows = await all<{ team_id: string; players: number }>("SELECT team_id, count(*) players FROM players WHERE status != 'inactive' GROUP BY team_id");
  return new Map(rows.map((r) => [r.team_id, r.players]));
}

export async function weeklySessionDays() {
  const rows = await all<{ team_id: string; days: number }>(
    "SELECT team_id, count(DISTINCT strftime('%w', date)) days FROM training_sessions WHERE date >= date('now', '-60 day') OR status = 'scheduled' GROUP BY team_id",
  );
  return new Map(rows.map((r) => [r.team_id, r.days]));
}

export async function familiesByTeam() {
  const rows = await all<{ team_id: string; families: number }>(
    "SELECT p.team_id, count(DISTINCT pp.parent_id) families FROM players p JOIN parent_players pp ON pp.player_id = p.id GROUP BY p.team_id",
  );
  return new Map(rows.map((r) => [r.team_id, r.families]));
}

export async function countSessions(teamIds: string[], status: TrainingSession["status"]) {
  const r = await first<{ c: number }>("SELECT count(*) c FROM training_sessions WHERE status = ? AND team_id IN (SELECT value FROM json_each(?))", status, inList(teamIds));
  return n(r?.c);
}

/** Copy of `o` without `keys` (strip internal fields before data reaches the client). */
export function omit<T extends object, K extends keyof T>(o: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...o };
  for (const k of keys) delete copy[k];
  return copy;
}

export type ContactMessage = { id: string; name: string; email: string; phone?: string; topic: string; message: string; status: "new" | "handled"; createdAt: string };

export async function contactMessages(): Promise<ContactMessage[]> {
  const rows = await all("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 500");
  return rows.map((r) => ({
    id: String(r.id), name: String(r.name), email: String(r.email), phone: s(r.phone), topic: String(r.topic ?? "General"), message: String(r.message),
    status: r.status as ContactMessage["status"], createdAt: String(r.created_at),
  }));
}

export async function countNewMessages() {
  return n((await first<{ c: number }>("SELECT count(*) c FROM contact_messages WHERE status = 'new'"))?.c);
}

/* ── Finance ──────────────────────────────────────────────────── */

export async function payments(f: { from?: string; to?: string; playerIds?: string[] } = {}): Promise<Payment[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (f.from) {
    where.push("month >= ?");
    args.push(f.from);
  }
  if (f.to) {
    where.push("month <= ?");
    args.push(f.to);
  }
  if (f.playerIds) {
    where.push("player_id IN (SELECT value FROM json_each(?))");
    args.push(inList(f.playerIds));
  }
  const rows = await all(`SELECT * FROM payments${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY paid_on DESC, created_at DESC`, ...args);
  return rows.map((r) => ({
    id: String(r.id), playerId: String(r.player_id), month: String(r.month), amount: n(r.amount), paidOn: String(r.paid_on), method: r.method as Payment["method"], note: s(r.note),
  }));
}

export async function expenses(f: { from?: string; to?: string } = {}): Promise<Expense[]> {
  const where: string[] = [];
  const args: string[] = [];
  if (f.from) {
    where.push("date >= ?");
    args.push(f.from);
  }
  if (f.to) {
    where.push("date <= ?");
    args.push(f.to);
  }
  const rows = await all(`SELECT * FROM expenses${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY date DESC, created_at DESC`, ...args);
  return rows.map((r) => ({ id: String(r.id), date: String(r.date), category: r.category as Expense["category"], amount: n(r.amount), description: s(r.description) }));
}

/* ── Staff shown on the site (no login) & quick-form leads ─────── */

export type StaffMember = { id: string; name: string; title: string; phone?: string; photo?: string; avatar?: string; departmentId?: string; sortOrder: number; isPublic: boolean };

/** Club members (the members page). A member whose number has an account shows that account's photo. */
export async function staff(l: Locale, opts: { publicOnly?: boolean } = {}): Promise<StaffMember[]> {
  const rows = await all(
    `SELECT s.*, u.id user_id, u.avatar_key FROM staff s LEFT JOIN users u ON u.phone = s.phone${opts.publicOnly ? " WHERE s.is_public = 1" : ""} ORDER BY s.sort_order, s.rowid`,
  );
  const p = picker(l);
  return rows.map((r) => ({
    id: String(r.id), name: p.req(r.name_i18n), title: p.req(r.title_i18n), phone: s(r.phone), photo: s(r.photo),
    avatar: r.user_id ? fileUrl("avatar", String(r.user_id), s(r.avatar_key)) : undefined, departmentId: s(r.department_id), sortOrder: n(r.sort_order), isPublic: !!r.is_public,
  }));
}

export type Department = { id: string; name: string; sortOrder: number };

export async function departments(l: Locale): Promise<Department[]> {
  const p = picker(l);
  return (await all("SELECT * FROM departments ORDER BY sort_order, rowid")).map((r) => ({ id: String(r.id), name: p.req(r.name_i18n), sortOrder: n(r.sort_order) }));
}

export type Activity = { id: string; name: string; schedule: string; image?: string; sortOrder: number };

export async function activities(l: Locale): Promise<Activity[]> {
  const p = picker(l);
  return (await all("SELECT * FROM activities ORDER BY sort_order, created_at")).map((r) => ({
    id: String(r.id), name: p.req(r.name_i18n), schedule: p.req(r.schedule_i18n), image: fileUrl("activity", String(r.id), s(r.image_key)), sortOrder: n(r.sort_order),
  }));
}

export type ActivityBooking = { id: string; activityId: string; activity: string; userId: string; name: string; phone: string; role: string; status: "new" | "contacted" | "closed"; createdAt: string };

export async function activityBookings(l: Locale): Promise<ActivityBooking[]> {
  const p = picker(l);
  const rows = await all(
    "SELECT b.*, a.name_i18n activity_i18n, u.name_i18n, u.phone, u.role FROM activity_bookings b JOIN activities a ON a.id = b.activity_id JOIN users u ON u.id = b.user_id ORDER BY b.created_at DESC",
  );
  return rows.map((r) => ({
    id: String(r.id), activityId: String(r.activity_id), activity: p.req(r.activity_i18n), userId: String(r.user_id), name: p.req(r.name_i18n), phone: String(r.phone),
    role: String(r.role), status: r.status as ActivityBooking["status"], createdAt: String(r.created_at),
  }));
}

export async function countNewActivityBookings() {
  return n((await first<{ c: number }>("SELECT count(*) c FROM activity_bookings WHERE status = 'new'"))?.c);
}

export type Lead = { id: string; name: string; birthYear?: number; phone: string; note?: string; status: "new" | "contacted" | "approved" | "registered" | "closed"; playerId?: string; createdAt: string };

export async function leads(): Promise<Lead[]> {
  const rows = await all("SELECT * FROM leads ORDER BY created_at DESC");
  return rows.map((r) => ({ id: String(r.id), name: String(r.name), birthYear: r.birth_year ? n(r.birth_year) : undefined, phone: String(r.phone), note: s(r.note), status: r.status as Lead["status"], playerId: s(r.player_id), createdAt: String(r.created_at) }));
}

export async function countNewLeads() {
  return n((await first<{ c: number }>("SELECT count(*) c FROM leads WHERE status = 'new'"))?.c);
}
