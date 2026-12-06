/**
 * Domain model. Mirrors db/schema.sql (Cloudflare D1) one-to-one so the
 * mock data layer can be swapped for real queries without touching the UI.
 *
 * IDs are opaque public identifiers (e.g. "pl_7Hq2…"), never sequential
 * integers, so they can't be enumerated by editing a URL.
 */

export type ID = string;
export type ISODate = string; // 2026-10-01
export type ISODateTime = string; // 2026-10-01T18:00:00+02:00

export type Role = "admin" | "coach" | "player";
export type AccountStatus = "active" | "invited" | "suspended";

export interface User {
  id: ID;
  role: Role;
  /** owner → everything; office → all but staff accounts & settings; media → Media and News only */
  adminLevel?: "owner" | "office" | "media";
  phone: string; // sign-in identifier (normalised, see lib/phone.ts)
  email?: string;
  name: string;
  /** profile photo URL (/api/files/avatar/…), when one was added */
  avatar?: string;
  status: AccountStatus;
  createdAt: ISODateTime;
  lastLoginAt?: ISODateTime;
}

/** Guardian contact record. Guardians don't sign in — each player has their own account. */
export interface Parent {
  id: ID;
  name: string;
  email?: string;
  phone: string;
  relationship: "Father" | "Mother" | "Guardian";
  playerIds: ID[];
  joinedAt: ISODate;
}

export type Position = "Goalkeeper" | "Defender" | "Midfielder" | "Forward";
export type Foot = "Right" | "Left" | "Both";

export interface Player {
  id: ID;
  slug: string;
  firstName: string;
  lastName: string;
  dob: ISODate;
  number: number;
  position: Position;
  role: string; // e.g. "Inside Forward"
  foot: Foot;
  teamId: ID;
  coachIds: ID[];
  parentIds: ID[];
  programId: ID;
  joinedAt: ISODate;
  photo?: string; // media manifest slug or null → monogram
  /** profile photo of the player's account */
  avatar?: string;
  status: "active" | "trial" | "inactive";
  medicalNotes?: string; // private
  userId?: ID; // the player's own login
  monthlyFee?: number; // subscription override (undefined → the program's fee)
}

export interface Coach {
  id: ID;
  slug: string;
  userId: ID;
  name: string;
  title: string;
  photo: string;
  /** profile photo of the coach's account, preferred over `photo` */
  avatar?: string;
  licenses: string[];
  yearsExperience: number;
  specialties: string[];
  teamIds: ID[];
  bio: string;
  quote: string;
  nationality: string;
}

/** Short team label — the birth years, e.g. "2013–15". */
export type AgeGroup = string;

export interface Team {
  id: ID;
  slug: string;
  name: string; // "U12 Marine"
  ageGroup: AgeGroup;
  headCoachId: ID;
  assistantCoachIds: ID[];
  programId: ID;
  formation: string;
  color: string;
  season: string;
}

export interface Program {
  id: ID;
  slug: string;
  name: string;
  ages: string;
  /** the group's category name (البراعم, الأشبال, …) */
  category?: string;
  minAge: number;
  maxAge: number;
  tagline: string;
  summary: string;
  description: string;
  sessionsPerWeek: number;
  sessionMinutes: number;
  squadSize: string;
  monthlyFee: number;
  currency: string;
  objectives: string[];
  schedule: { day: Weekday; time: string; focus: string; location: string }[];
  coachIds: ID[];
  image: string;
  gallery: string[];
  video?: string;
  color: string;
}

export type Weekday = "Saturday" | "Sunday" | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";
export type SessionType = "Technical" | "Tactical" | "Fitness" | "Finishing" | "Goalkeeping" | "Match Prep" | "Recovery";

export interface TrainingSession {
  id: ID;
  teamId: ID;
  coachId: ID;
  date: ISODate;
  start: string; // "18:00"
  end: string;
  location: string;
  type: SessionType;
  focus: string;
  status: "scheduled" | "completed" | "cancelled";
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  id: ID;
  sessionId: ID;
  playerId: ID;
  date: ISODate;
  status: AttendanceStatus;
  note?: string;
}

export type SkillCategory = "technical" | "physical" | "tactical" | "mental";

export const SKILLS: Record<SkillCategory, { key: string; label: string }[]> = {
  technical: [
    { key: "ballControl", label: "Ball Control" },
    { key: "passing", label: "Passing" },
    { key: "dribbling", label: "Dribbling" },
    { key: "shooting", label: "Shooting" },
  ],
  physical: [
    { key: "speed", label: "Speed" },
    { key: "agility", label: "Agility" },
    { key: "stamina", label: "Stamina" },
    { key: "strength", label: "Strength" },
  ],
  tactical: [
    { key: "positioning", label: "Positioning" },
    { key: "decisionMaking", label: "Decision Making" },
    { key: "awareness", label: "Awareness" },
  ],
  mental: [
    { key: "discipline", label: "Discipline" },
    { key: "confidence", label: "Confidence" },
    { key: "teamwork", label: "Teamwork" },
  ],
};

export interface Assessment {
  id: ID;
  playerId: ID;
  coachId: ID;
  date: ISODate;
  period: string; // "September 2026"
  scores: Record<string, number>; // skill key → 0..100
  summary: string;
  published: boolean;
}

export interface DevelopmentGoal {
  id: ID;
  playerId: ID;
  title: string;
  category: SkillCategory;
  progress: number;
  target: ISODate;
  createdBy: ID;
  status: "active" | "achieved";
}

export interface CoachFeedback {
  id: ID;
  playerId: ID;
  coachId: ID;
  date: ISODate;
  context: string; // "After U12 vs Smouha"
  body: string;
  tags: string[];
}

export interface Milestone {
  id: ID;
  playerId: ID;
  kind: "sessions" | "attendance" | "first-goal" | "most-improved" | "tournament" | "captain" | "clean-sheet" | "selection";
  title: string;
  description: string;
  date: ISODate;
}

export interface JourneyEvent {
  date: ISODate;
  title: string;
  detail: string;
}

export type MatchStatus = "upcoming" | "live" | "finished" | "postponed";

export interface MatchGoal {
  minute: number;
  playerId?: ID;
  scorer: string;
  assist?: string;
  /** "home" = scored by Marine Mada, "away" = scored by the opponent */
  side: "home" | "away";
}

export interface Match {
  id: ID;
  slug: string;
  teamId: ID;
  opponent: string;
  opponentShort: string;
  competition: string;
  tournamentId?: ID;
  date: ISODateTime;
  venue: string;
  home: boolean;
  status: MatchStatus;
  score?: { us: number; them: number };
  goals: MatchGoal[];
  playerOfTheMatch?: string;
  report?: string;
  stats?: { possession: number; shots: number; shotsOnTarget: number; corners: number };
  media: string[];
  highlight?: string;
}

export interface Tournament {
  id: ID;
  slug: string;
  name: string;
  season: string;
  startDate: ISODate;
  endDate: ISODate;
  location: string;
  teamIds: ID[];
  result: string; // "Champions", "Runners-up", "Semi-final"
  placement: number;
  summary: string;
  image: string;
}

export interface Trophy {
  id: ID;
  title: string;
  subtitle: string;
  year: number;
  kind: "cup" | "league" | "award" | "medal";
  teamId?: ID;
  tournamentId?: ID;
}

export type MediaVisibility = "public" | "private";
export type MediaCategory = "matchday" | "training" | "tournaments" | "behind-the-scenes";

export interface MediaItem {
  id: ID;
  type: "image" | "video";
  src: string; // manifest slug for images, file stem for videos (static files)
  url?: string; // set for uploaded files: served by /api/media/[id] with a permission check
  title: string;
  category: MediaCategory;
  visibility: MediaVisibility;
  playerIds: ID[]; // players this item is linked to (private access)
  teamId?: ID;
  matchId?: ID;
  date: ISODate;
  orientation: "landscape" | "portrait" | "square";
}

export type NotificationKind = "training" | "match" | "assessment" | "feedback" | "announcement" | "media";

export interface Notification {
  id: ID;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: ISODateTime;
  audience: { type: "all" } | { type: "team"; teamId: ID } | { type: "player"; playerId: ID };
  readBy: ID[]; // user ids
  href?: string;
}

export interface NewsArticle {
  id: ID;
  slug: string;
  title: string;
  excerpt: string;
  category: "Tournament" | "Match Report" | "Academy" | "Achievement" | "Event";
  date: ISODate;
  author: string;
  image: string;
  readMinutes: number;
  body: { type: "p" | "h2" | "quote"; text: string }[];
  featured?: boolean;
}

/** A player's self-service sign-up, waiting for the academy's approval. */
export interface RegistrationApplication {
  id: ID;
  createdAt: ISODateTime;
  status: "new" | "contacted" | "accepted" | "declined";
  phone: string; // the player's sign-in phone
  playerId?: ID; // set once approved
  parent: { name: string; email?: string; phone: string; relationship: string };
  child: { firstName: string; lastName: string; dob: ISODate; position?: string; experience?: string; club?: string; medical?: string };
  programId: ID;
  preferredSlot?: string;
  notes?: string;
}

export interface CalendarEvent {
  id: ID;
  kind: "training" | "match" | "tournament" | "event" | "holiday";
  title: string;
  start: ISODateTime;
  end: ISODateTime;
  location?: string;
  teamId?: ID;
  detail?: string;
}

export interface Session {
  user: User;
  player?: Player;
  coach?: Coach;
}

export type PaymentMethod = "cash" | "instapay" | "wallet" | "bank";
export type ExpenseCategory = "salaries" | "pitch" | "equipment" | "transport" | "tournaments" | "marketing" | "utilities" | "other";

export interface Payment {
  id: ID;
  playerId: ID;
  month: string; // YYYY-MM
  amount: number;
  paidOn: ISODate;
  method: PaymentMethod;
  note?: string;
}

export interface Expense {
  id: ID;
  date: ISODate;
  category: ExpenseCategory;
  amount: number;
  description?: string;
}
