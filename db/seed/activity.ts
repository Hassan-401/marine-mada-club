import {
  SKILLS,
  type Assessment,
  type AttendanceRecord,
  type AttendanceStatus,
  type CoachFeedback,
  type DevelopmentGoal,
  type JourneyEvent,
  type Milestone,
  type SessionType,
  type TrainingSession,
  type Weekday,
} from "@/types/domain";
import { coaches, ids, players, teams } from "./core";
import { addDays, clamp, eachDay, hash, mulberry32, oid, weekday } from "./util";

/* ── Weekly team schedules ────────────────────────────────────── */

type Slot = { day: Weekday; start: string; end: string; type: SessionType; focus: string; location: string; coach?: string };

export const TEAM_SCHEDULES: Record<string, Slot[]> = {
  u8: [
    { day: "Sunday", start: "17:00", end: "18:00", type: "Technical", focus: "Ball mastery & coordination", location: "Field C" },
    { day: "Thursday", start: "17:00", end: "18:00", type: "Technical", focus: "Small-sided games", location: "Field C" },
  ],
  u10: [
    { day: "Sunday", start: "18:00", end: "19:15", type: "Technical", focus: "First touch & passing", location: "Field B" },
    { day: "Tuesday", start: "18:00", end: "19:15", type: "Fitness", focus: "Agility & coordination", location: "Field C" },
    { day: "Thursday", start: "18:00", end: "19:15", type: "Tactical", focus: "Playing out from the back", location: "Field B" },
  ],
  u12: [
    { day: "Saturday", start: "18:00", end: "19:30", type: "Technical", focus: "Ball control & weak foot", location: "Field A" },
    { day: "Monday", start: "19:00", end: "20:30", type: "Fitness", focus: "Speed & agility circuits", location: "Field B", coach: "omar-fathy" },
    { day: "Wednesday", start: "18:00", end: "19:30", type: "Tactical", focus: "Pressing triggers in 3-3-2", location: "Field A" },
  ],
  u14: [
    { day: "Sunday", start: "19:00", end: "20:45", type: "Tactical", focus: "Build-up patterns", location: "Field A" },
    { day: "Tuesday", start: "19:00", end: "20:30", type: "Fitness", focus: "Strength & conditioning", location: "Performance Gym", coach: "omar-fathy" },
    { day: "Wednesday", start: "19:30", end: "21:00", type: "Finishing", focus: "Finishing in the box", location: "Field B" },
    { day: "Thursday", start: "19:00", end: "20:30", type: "Match Prep", focus: "Opposition walkthrough", location: "Field A" },
  ],
  u16: [
    { day: "Saturday", start: "19:30", end: "21:15", type: "Technical", focus: "Receiving on the half-turn", location: "Field B" },
    { day: "Monday", start: "20:00", end: "21:45", type: "Tactical", focus: "Defensive block & transitions", location: "Field A" },
    { day: "Wednesday", start: "20:00", end: "21:30", type: "Fitness", focus: "Power & injury prevention", location: "Performance Gym", coach: "omar-fathy" },
    { day: "Thursday", start: "20:00", end: "21:30", type: "Match Prep", focus: "Set pieces", location: "Field B" },
  ],
  u18: [
    { day: "Saturday", start: "08:00", end: "10:00", type: "Tactical", focus: "Game model principles", location: "Main Pitch" },
    { day: "Sunday", start: "20:00", end: "22:00", type: "Technical", focus: "Combination play", location: "Main Pitch" },
    { day: "Monday", start: "20:00", end: "21:30", type: "Fitness", focus: "Strength block", location: "Performance Gym", coach: "omar-fathy" },
    { day: "Tuesday", start: "20:00", end: "22:00", type: "Finishing", focus: "Finishing & crossing", location: "Main Pitch" },
    { day: "Thursday", start: "20:00", end: "21:30", type: "Match Prep", focus: "Opposition analysis", location: "Main Pitch" },
  ],
};

const SEASON_START = "2026-02-01";
const SEASON_HORIZON = "2026-11-15";
const CUTOFF = "2026-10-02"; // sessions up to (and incl.) this date are completed
const HOLIDAYS = new Set(["2026-03-20", "2026-03-21", "2026-05-27", "2026-05-28", "2026-10-06"]);

export const sessions: TrainingSession[] = [];
for (const team of teams) {
  const slots = TEAM_SCHEDULES[team.slug];
  for (const date of eachDay(SEASON_START, SEASON_HORIZON)) {
    if (HOLIDAYS.has(date)) continue;
    for (const s of slots) {
      if (weekday(date) !== s.day) continue;
      const done = date < CUTOFF || (date === CUTOFF && s.start < "17:30");
      sessions.push({
        id: oid("ss", `${team.slug}-${date}-${s.start}`),
        teamId: team.id,
        coachId: s.coach ? ids.C(s.coach) : team.headCoachId,
        date,
        start: s.start,
        end: s.end,
        location: s.location,
        type: s.type,
        focus: s.focus,
        status: done ? "completed" : "scheduled",
      });
    }
  }
}

/* ── Attendance ───────────────────────────────────────────────── */

const AHMED = ids.player("ahmed-mohamed");
// Ahmed's September: 11 present, 1 absent, 1 late (92%)
const AHMED_OVERRIDES: Record<string, AttendanceStatus> = { "2026-09-14": "absent", "2026-09-23": "late" };

export const attendance: AttendanceRecord[] = [];
for (const p of players) {
  const rnd = mulberry32(hash("att" + p.id));
  const reliability = 0.86 + rnd() * 0.1;
  for (const s of sessions) {
    if (s.teamId !== p.teamId || s.status !== "completed" || s.date < p.joinedAt) continue;
    let status: AttendanceStatus;
    if (p.id === AHMED && s.date >= "2026-09-01") status = AHMED_OVERRIDES[s.date] ?? "present";
    else {
      const r = rnd();
      status = r < reliability ? "present" : r < reliability + 0.05 ? "late" : r < reliability + 0.07 ? "excused" : "absent";
    }
    attendance.push({
      id: oid("at", p.id + s.id),
      sessionId: s.id,
      playerId: p.id,
      date: s.date,
      status,
      note: status === "excused" ? "School exam" : status === "late" ? "Arrived 15 min late" : undefined,
    });
  }
}

/* ── Assessments ──────────────────────────────────────────────── */

const ALL_SKILLS = Object.values(SKILLS).flat().map((s) => s.key);
const MONTHS = [
  ["2026-02-27", "February 2026"],
  ["2026-03-28", "March 2026"],
  ["2026-04-28", "April 2026"],
  ["2026-05-28", "May 2026"],
  ["2026-06-27", "June 2026"],
  ["2026-07-29", "July 2026"],
  ["2026-08-29", "August 2026"],
  ["2026-09-28", "September 2026"],
] as const;

/** Ahmed's hand-tuned trajectory (matches the brief's example numbers). */
const AHMED_FINAL: Record<string, number> = {
  ballControl: 86, passing: 80, dribbling: 90, shooting: 80,
  speed: 79, agility: 84, stamina: 70, strength: 71,
  positioning: 81, decisionMaking: 77, awareness: 73,
  discipline: 80, confidence: 82, teamwork: 75,
};
const AHMED_AUG: Record<string, number> = {
  ballControl: 79, passing: 74, dribbling: 84, shooting: 75,
  speed: 75, agility: 78, stamina: 65, strength: 66,
  positioning: 72, decisionMaking: 68, awareness: 67,
  discipline: 76, confidence: 75, teamwork: 71,
};

const SUMMARIES = [
  "Clear progress this month. Sharper first touch and more willing to receive under pressure.",
  "Consistent month. Works hard in every session; next step is scanning before receiving.",
  "Excellent attitude. Physical gains are visible — now we want that intensity for the full session.",
  "Good tactical understanding emerging. Needs to communicate more with teammates.",
  "Strong month in matches. Decision making in the final third has improved noticeably.",
];

export const assessments: Assessment[] = [];
for (const p of players) {
  const rnd = mulberry32(hash("as" + p.id));
  const base = 48 + rnd() * 14 + (p.teamId === ids.T("u18") ? 16 : p.teamId === ids.T("u16") ? 12 : p.teamId === ids.T("u14") ? 8 : 0);
  const months = MONTHS.filter(([d]) => d > addDays(p.joinedAt, 20));
  const finalScores: Record<string, number> = {};
  for (const k of ALL_SKILLS) finalScores[k] = clamp(Math.round(base + 14 + rnd() * 18), 40, 95);

  months.forEach(([date, period], i) => {
    const left = months.length - 1 - i;
    let scores: Record<string, number>;
    if (p.id === AHMED) {
      if (left === 0) scores = AHMED_FINAL;
      else if (left === 1) scores = AHMED_AUG;
      else scores = Object.fromEntries(ALL_SKILLS.map((k) => [k, clamp(Math.round(AHMED_AUG[k] - left * 3.6 + (hash(k + left) % 3)), 35, 95)]));
    } else {
      scores = Object.fromEntries(ALL_SKILLS.map((k) => [k, clamp(Math.round(finalScores[k] - left * (2 + rnd() * 2.2) + (rnd() - 0.5) * 2), 30, 96)]));
    }
    assessments.push({
      id: oid("as", p.id + date),
      playerId: p.id,
      coachId: p.coachIds[0],
      date,
      period,
      scores,
      summary:
        p.id === AHMED && left === 0
          ? "Ahmed's best month since joining. His first touch now sets up his next action, and his decision making in the final third has jumped. Weak-foot passing and stamina are the next targets."
          : SUMMARIES[Math.floor(rnd() * SUMMARIES.length)],
      published: true,
    });
  });
}

/* ── Development goals ────────────────────────────────────────── */

const GOAL_POOL: [string, DevelopmentGoal["category"]][] = [
  ["Improve weak foot", "technical"],
  ["Improve passing accuracy", "technical"],
  ["Improve stamina", "physical"],
  ["Improve positioning", "tactical"],
  ["Scan before receiving", "tactical"],
  ["Lead warm-ups with confidence", "mental"],
  ["Win more aerial duels", "physical"],
  ["Shoot early with both feet", "technical"],
];

export const goals: DevelopmentGoal[] = [];
for (const p of players) {
  const rnd = mulberry32(hash("gl" + p.id));
  const picks =
    p.id === AHMED
      ? ([["Improve weak foot", "technical", 75], ["Improve passing accuracy", "technical", 60], ["Improve stamina", "physical", 80], ["Improve positioning", "tactical", 70]] as const)
      : [0, 1, 2].map(() => {
          const g = GOAL_POOL[Math.floor(rnd() * GOAL_POOL.length)];
          return [g[0], g[1], Math.round(30 + rnd() * 60)] as const;
        });
  const seen = new Set<string>();
  picks.forEach(([title, category, progress]) => {
    if (seen.has(title)) return;
    seen.add(title);
    goals.push({
      id: oid("gl", p.id + title),
      playerId: p.id,
      title,
      category,
      progress,
      target: "2026-12-15",
      createdBy: p.coachIds[0],
      status: progress >= 100 ? "achieved" : "active",
    });
  });
}
goals.push({
  id: oid("gl", AHMED + "first-touch"),
  playerId: AHMED,
  title: "Cushion first touch on the half-turn",
  category: "technical",
  progress: 100,
  target: "2026-08-31",
  createdBy: ids.C("karim-mostafa"),
  status: "achieved",
});

/* ── Coach feedback ───────────────────────────────────────────── */

const coachName = (id: string) => coaches.find((c) => c.id === id)!.name;

export const feedback: CoachFeedback[] = [
  {
    id: oid("fb", "ahmed-1"),
    playerId: AHMED,
    coachId: ids.C("karim-mostafa"),
    date: "2026-09-28",
    context: "September assessment",
    body: "Ahmed has shown significant improvement in his first touch and decision making. He should focus more on his weak-foot passing.",
    tags: ["First touch", "Decision making", "Weak foot"],
  },
  {
    id: oid("fb", "ahmed-2"),
    playerId: AHMED,
    coachId: ids.C("karim-mostafa"),
    date: "2026-09-26",
    context: "After U12 vs ZED Academy (1–1)",
    body: "Brilliant movement between the lines in the first half. When we lose the ball, I want Ahmed to be the first one pressing — he did it twice and we won the ball back both times.",
    tags: ["Pressing", "Movement"],
  },
  {
    id: oid("fb", "ahmed-3"),
    playerId: AHMED,
    coachId: ids.C("omar-fathy"),
    date: "2026-09-21",
    context: "Fitness session",
    body: "Sprint times are down 0.2s since July. Stamina is the next step — encourage light jogging or swimming twice a week at home.",
    tags: ["Speed", "Stamina"],
  },
  {
    id: oid("fb", "ahmed-4"),
    playerId: AHMED,
    coachId: ids.C("karim-mostafa"),
    date: "2026-08-29",
    context: "After U12 vs Smouha SC (3–1)",
    body: "Two goals and player of the match. Both finishes came from scanning early and arriving on time in the box. Proud of this one.",
    tags: ["Finishing", "Scanning"],
  },
  {
    id: oid("fb", "omar-1"),
    playerId: ids.player("omar-mohamed"),
    coachId: ids.C("mahmoud-saleh"),
    date: "2026-09-27",
    context: "September assessment",
    body: "Omar's left foot is a real weapon already. He's becoming more vocal in games and helping teammates — lovely to see. Let's keep working on using his right foot to stop the ball.",
    tags: ["Left foot", "Communication"],
  },
  {
    id: oid("fb", "omar-2"),
    playerId: ids.player("omar-mohamed"),
    coachId: ids.C("mahmoud-saleh"),
    date: "2026-09-10",
    context: "U10 Technical session",
    body: "Scored a great goal in our end-of-session game after beating two defenders. Confidence is growing every week.",
    tags: ["Dribbling", "Confidence"],
  },
];
// Generic feedback for other players
for (const p of players) {
  if (p.id === AHMED || p.id === ids.player("omar-mohamed")) continue;
  feedback.push({
    id: oid("fb", p.id),
    playerId: p.id,
    coachId: p.coachIds[0],
    date: "2026-09-28",
    context: "September assessment",
    body: `${p.firstName} had a solid month. ${coachName(p.coachIds[0]).split(" ")[0]} would like to see more communication on the pitch and consistent effort in the final 15 minutes of sessions.`,
    tags: ["Communication", "Work rate"],
  });
}

/* ── Milestones (no rankings — personal achievements only) ────── */

export const milestones: Milestone[] = [
  { id: oid("ms", "a1"), playerId: AHMED, kind: "sessions", title: "10 Training Sessions", description: "Completed first 10 sessions at the academy.", date: "2026-02-09" },
  { id: oid("ms", "a2"), playerId: AHMED, kind: "first-goal", title: "First Goal", description: "Scored on his competitive debut against Sporting Academy.", date: "2026-03-14" },
  { id: oid("ms", "a3"), playerId: AHMED, kind: "most-improved", title: "Most Improved", description: "Biggest technical improvement in the U12 squad — Q2.", date: "2026-06-30" },
  { id: oid("ms", "a4"), playerId: AHMED, kind: "selection", title: "U12 Squad Selection", description: "Selected for the U12 competitive squad.", date: "2026-06-12" },
  { id: oid("ms", "a5"), playerId: AHMED, kind: "tournament", title: "Tournament Champion", description: "Alexandria Youth Championship winner.", date: "2026-09-12" },
  { id: oid("ms", "a6"), playerId: AHMED, kind: "attendance", title: "90% Attendance", description: "Attended over 90% of sessions in September.", date: "2026-09-30" },
  { id: oid("ms", "a7"), playerId: AHMED, kind: "sessions", title: "75 Training Sessions", description: "Seventy-five sessions completed.", date: "2026-09-16" },
  { id: oid("ms", "o1"), playerId: ids.player("omar-mohamed"), kind: "sessions", title: "10 Training Sessions", description: "Completed first 10 sessions.", date: "2026-02-15" },
  { id: oid("ms", "o2"), playerId: ids.player("omar-mohamed"), kind: "tournament", title: "Tournament Participant", description: "Played in the Spring Cup.", date: "2026-04-18" },
  { id: oid("ms", "o3"), playerId: ids.player("omar-mohamed"), kind: "first-goal", title: "First Goal", description: "Opened his account against Olympic Club U10.", date: "2026-04-18" },
];
for (const p of players) {
  if (p.id === AHMED || p.id === ids.player("omar-mohamed")) continue;
  milestones.push({ id: oid("ms", p.id + "s"), playerId: p.id, kind: "sessions", title: "50 Training Sessions", description: "Half-century of sessions completed.", date: "2026-05-20" });
  if (hash(p.id) % 3 === 0) milestones.push({ id: oid("ms", p.id + "t"), playerId: p.id, kind: "tournament", title: "Tournament Participant", description: "Represented the academy in tournament play.", date: "2026-04-18" });
}

/* ── Player journeys ──────────────────────────────────────────── */

export const journeys: Record<string, JourneyEvent[]> = {
  [AHMED]: [
    { date: "2026-01-10", title: "Joined Academy", detail: "Started in the Development program after a two-session trial." },
    { date: "2026-02-27", title: "First Assessment", detail: "Baseline set across 14 skills. Dribbling identified as a standout strength." },
    { date: "2026-04-28", title: "Improved Ball Control", detail: "+11 points in ball control since February." },
    { date: "2026-06-12", title: "Selected for U12 Team", detail: "Promoted to the U12 competitive squad." },
    { date: "2026-09-12", title: "Won First Tournament", detail: "Alexandria Youth Championship — unbeaten, 4 goals." },
  ],
  [ids.player("omar-mohamed")]: [
    { date: "2026-01-10", title: "Joined Academy", detail: "Started alongside his brother Ahmed." },
    { date: "2026-02-27", title: "First Assessment", detail: "Baseline set. Natural left foot noted." },
    { date: "2026-04-18", title: "First Goal", detail: "Scored in the Spring Cup group stage." },
    { date: "2026-09-27", title: "U10 Regular", detail: "Started every U10 league match this season." },
  ],
};
