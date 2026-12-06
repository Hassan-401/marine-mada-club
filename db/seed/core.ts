import type { Coach, Parent, Player, Program, Team, User } from "@/types/domain";
import { oid } from "./util";

/* ── Programs ─────────────────────────────────────────────────── */

export const programs: Program[] = [
  {
    id: oid("pg", "grassroots"),
    slug: "grassroots",
    name: "Grassroots",
    ages: "Ages 5–8",
    minAge: 5,
    maxAge: 8,
    tagline: "Fall in love with the ball.",
    summary: "Play-based sessions that build coordination, confidence and a first touch that sticks.",
    description:
      "Our youngest players learn through games, not lectures. Every session is designed around maximum ball contact, small-sided play and fundamental movement skills — running, jumping, balancing and changing direction. Coaches track each child's confidence and coordination so parents can see progress from the very first month.",
    sessionsPerWeek: 2,
    sessionMinutes: 60,
    squadSize: "Max 12 per coach",
    monthlyFee: 950,
    currency: "EGP",
    objectives: [
      "Fundamental movement: balance, agility, coordination",
      "1,000+ ball touches every session",
      "Basic dribbling, stopping and passing",
      "Small-sided games (3v3, 4v4) to learn decision making",
      "Teamwork, listening and enjoying the game",
    ],
    schedule: [
      { day: "Sunday", time: "17:00", focus: "Ball Mastery", location: "Field C" },
      { day: "Thursday", time: "17:00", focus: "Fun Games", location: "Field C" },
    ],
    coachIds: [oid("co", "mahmoud-saleh")],
    image: "duel",
    gallery: ["drill-green", "bench-kids", "discs", "cone-dribble"],
    video: "drills-2",
    color: "#c9a467",
  },
  {
    id: oid("pg", "development"),
    slug: "development",
    name: "Development",
    ages: "Ages 9–12",
    minAge: 9,
    maxAge: 12,
    tagline: "Where technique becomes instinct.",
    summary: "The golden age of learning. Technical repetition, positional understanding and competitive league football.",
    description:
      "Between nine and twelve, players absorb technique faster than at any other age. The Development program combines high-repetition technical work with the first layers of tactical understanding — positions, shape and when to pass versus dribble. Players enter league fixtures and receive monthly assessments across technical, physical, tactical and mental pillars.",
    sessionsPerWeek: 3,
    sessionMinutes: 90,
    squadSize: "Max 16 per squad",
    monthlyFee: 1350,
    currency: "EGP",
    objectives: [
      "Two-footed passing and receiving under pressure",
      "1v1 attacking and defending",
      "Positional play in 7v7 and 9v9 formats",
      "Monthly individual assessments with goals",
      "Competitive league fixtures every other weekend",
    ],
    schedule: [
      { day: "Saturday", time: "18:00", focus: "Technical", location: "Field A" },
      { day: "Monday", time: "19:00", focus: "Fitness", location: "Field B" },
      { day: "Wednesday", time: "18:00", focus: "Tactical", location: "Field A" },
    ],
    coachIds: [oid("co", "karim-mostafa"), oid("co", "ahmed-hassan")],
    image: "sprint",
    gallery: ["indoor-drill", "team-talk", "coach-watching", "agility-ladder"],
    video: "drills",
    color: "#7a1527",
  },
  {
    id: oid("pg", "advanced"),
    slug: "advanced",
    name: "Advanced",
    ages: "Ages 13–16",
    minAge: 13,
    maxAge: 16,
    tagline: "Think faster than the game.",
    summary: "Tactical periodisation, strength & conditioning and video analysis for ambitious teenagers.",
    description:
      "Advanced players train like a professional youth team. Weekly microcycles balance tactical units, position-specific work and age-appropriate strength and conditioning. Players review match footage with their coaches and set measurable development goals each month.",
    sessionsPerWeek: 4,
    sessionMinutes: 105,
    squadSize: "Max 20 per squad",
    monthlyFee: 1750,
    currency: "EGP",
    objectives: [
      "Team tactics: pressing, build-up and transitions",
      "Position-specific training units",
      "Age-appropriate strength & conditioning",
      "Video analysis of every competitive match",
      "Regional league and tournament football",
    ],
    schedule: [
      { day: "Sunday", time: "19:00", focus: "Tactical", location: "Field A" },
      { day: "Tuesday", time: "19:00", focus: "Strength & Conditioning", location: "Performance Gym" },
      { day: "Wednesday", time: "19:30", focus: "Finishing", location: "Field B" },
      { day: "Thursday", time: "19:00", focus: "Match Prep", location: "Field A" },
    ],
    coachIds: [oid("co", "karim-mostafa"), oid("co", "omar-fathy")],
    image: "goalkeeper",
    gallery: ["mannequins", "hurdles", "match-balls", "dugout"],
    video: "strength",
    color: "#9a1d33",
  },
  {
    id: oid("pg", "elite"),
    slug: "elite",
    name: "Elite",
    ages: "Ages 17+",
    minAge: 17,
    maxAge: 21,
    tagline: "The final step before the first team.",
    summary: "A high-performance environment preparing players for trials with professional clubs.",
    description:
      "The Elite squad is invitation-only. Players train five times a week, compete in senior youth competition and follow individual performance plans built with our technical director. We manage club trial opportunities, showreels and scouting exposure for every player.",
    sessionsPerWeek: 5,
    sessionMinutes: 120,
    squadSize: "Invitation only · 22 players",
    monthlyFee: 2400,
    currency: "EGP",
    objectives: [
      "Professional training week and periodisation",
      "Individual performance plans",
      "Recovery, nutrition and sports psychology",
      "Showreels and scouting exposure",
      "Trial pathways with partner clubs",
    ],
    schedule: [
      { day: "Saturday", time: "08:00", focus: "Tactical", location: "Main Pitch" },
      { day: "Sunday", time: "20:00", focus: "Technical", location: "Main Pitch" },
      { day: "Monday", time: "20:00", focus: "Strength", location: "Performance Gym" },
      { day: "Tuesday", time: "20:00", focus: "Finishing", location: "Main Pitch" },
      { day: "Thursday", time: "20:00", focus: "Match Prep", location: "Main Pitch" },
    ],
    coachIds: [oid("co", "ahmed-hassan"), oid("co", "omar-fathy"), oid("co", "youssef-elmasry")],
    image: "senior-match",
    gallery: ["locker-room", "stand", "coach-4", "equipment"],
    video: "fitness",
    color: "#8a6a3a",
  },
];

/* ── Coaches ──────────────────────────────────────────────────── */

const C = (slug: string) => oid("co", slug);
const T = (slug: string) => oid("tm", slug);

export const coaches: Coach[] = [
  {
    id: C("ahmed-hassan"),
    slug: "ahmed-hassan",
    userId: oid("us", "coach-ahmed-hassan"),
    name: "Ahmed Hassan",
    title: "Head Coach · Technical Director",
    photo: "coach-4",
    licenses: ["UEFA B License", "CAF A License", "FA Youth Module 3"],
    yearsExperience: 12,
    specialties: ["Attacking play", "Player pathways", "Coach education"],
    teamIds: [T("u18"), T("u16")],
    bio: "A former Alexandria first-division midfielder, Ahmed founded Marine Mada's coaching curriculum in 2017. He oversees every program and personally leads the Elite squad.",
    quote: "We don't coach football. We coach footballers — one at a time.",
    nationality: "Egypt",
  },
  {
    id: C("karim-mostafa"),
    slug: "karim-mostafa",
    userId: oid("us", "coach-karim-mostafa"),
    name: "Karim Mostafa",
    title: "Lead Coach · U12 & U14",
    photo: "coach-2",
    licenses: ["CAF B License", "UEFA C License"],
    yearsExperience: 9,
    specialties: ["Ball mastery", "Positional play", "Match analysis"],
    teamIds: [T("u12"), T("u14")],
    bio: "Karim spent five years in the youth system of a Cairo Premier League club before joining Marine Mada. His U12 side won the 2026 Alexandria Youth Championship unbeaten.",
    quote: "Confidence on the ball is built in thousands of small moments.",
    nationality: "Egypt",
  },
  {
    id: C("youssef-elmasry"),
    slug: "youssef-elmasry",
    userId: oid("us", "coach-youssef-elmasry"),
    name: "Youssef El-Masry",
    title: "Goalkeeping Coach",
    photo: "coach-3",
    licenses: ["CAF Goalkeeping B", "UEFA GK C"],
    yearsExperience: 7,
    specialties: ["Shot stopping", "Distribution", "1v1 situations"],
    teamIds: [T("u14"), T("u16"), T("u18")],
    bio: "A former professional goalkeeper, Youssef runs dedicated goalkeeping units for every age group from U10 upwards.",
    quote: "A goalkeeper's first job is to be brave. The rest we can teach.",
    nationality: "Egypt",
  },
  {
    id: C("omar-fathy"),
    slug: "omar-fathy",
    userId: oid("us", "coach-omar-fathy"),
    name: "Omar Fathy",
    title: "Strength & Conditioning Coach",
    photo: "coach-1",
    licenses: ["NSCA-CSCS", "BSc Sports Science"],
    yearsExperience: 8,
    specialties: ["Youth athletic development", "Injury prevention", "Speed"],
    teamIds: [T("u14"), T("u16"), T("u18")],
    bio: "Omar designs age-appropriate physical programs that keep players fast, robust and injury-free through every growth spurt.",
    quote: "Strong players stay on the pitch. That's where development happens.",
    nationality: "Egypt",
  },
  {
    id: C("mahmoud-saleh"),
    slug: "mahmoud-saleh",
    userId: oid("us", "coach-mahmoud-saleh"),
    name: "Mahmoud Saleh",
    title: "Grassroots Lead · U8 & U10",
    photo: "coach-5",
    licenses: ["UEFA C License", "Child Safeguarding Cert."],
    yearsExperience: 6,
    specialties: ["Early-years coaching", "Fun-first sessions", "Coordination"],
    teamIds: [T("u8"), T("u10")],
    bio: "Mahmoud makes sure every child's first football experience is joyful. Parents know him as the coach who remembers every player's name on day one.",
    quote: "If they leave smiling, they'll come back hungry.",
    nationality: "Egypt",
  },
];

/* ── Teams ────────────────────────────────────────────────────── */

const P = (slug: string) => oid("pg", slug);

export const teams: Team[] = [
  { id: T("u8"), slug: "u8", name: "U8 Marine", ageGroup: "U8", headCoachId: C("mahmoud-saleh"), assistantCoachIds: [], programId: P("grassroots"), formation: "2-1-1", color: "#c9a467", season: "2026/27" },
  { id: T("u10"), slug: "u10", name: "U10 Marine", ageGroup: "U10", headCoachId: C("mahmoud-saleh"), assistantCoachIds: [], programId: P("development"), formation: "2-3-1", color: "#b48a4c", season: "2026/27" },
  { id: T("u12"), slug: "u12", name: "U12 Marine", ageGroup: "U12", headCoachId: C("karim-mostafa"), assistantCoachIds: [C("ahmed-hassan")], programId: P("development"), formation: "3-3-2", color: "#7a1527", season: "2026/27" },
  { id: T("u14"), slug: "u14", name: "U14 Marine", ageGroup: "U14", headCoachId: C("karim-mostafa"), assistantCoachIds: [C("omar-fathy"), C("youssef-elmasry")], programId: P("advanced"), formation: "4-3-3", color: "#9a1d33", season: "2026/27" },
  { id: T("u16"), slug: "u16", name: "U16 Marine", ageGroup: "U16", headCoachId: C("ahmed-hassan"), assistantCoachIds: [C("omar-fathy"), C("youssef-elmasry")], programId: P("advanced"), formation: "4-3-3", color: "#5a1120", season: "2026/27" },
  { id: T("u18"), slug: "u18", name: "U18 Marine", ageGroup: "U18", headCoachId: C("ahmed-hassan"), assistantCoachIds: [C("omar-fathy"), C("youssef-elmasry")], programId: P("elite"), formation: "4-2-3-1", color: "#8a6a3a", season: "2026/27" },
];

/* ── Players ──────────────────────────────────────────────────── */

type PlayerSeed = [first: string, last: string, team: string, number: number, position: Player["position"], role: string, dob: string, foot: Player["foot"], joined: string, parentKey: string];

const PLAYER_SEEDS: PlayerSeed[] = [
  ["Ahmed", "Mohamed", "u12", 10, "Forward", "Inside Forward", "2015-03-14", "Right", "2026-01-10", "mohamed-adel"],
  ["Youssef", "Tarek", "u12", 7, "Forward", "Winger", "2015-07-02", "Left", "2024-09-01", "tarek-ibrahim"],
  ["Ali", "Hossam", "u12", 4, "Defender", "Centre Back", "2015-01-22", "Right", "2023-09-03", "hossam-ali"],
  ["Hamza", "Sherif", "u12", 1, "Goalkeeper", "Goalkeeper", "2015-05-30", "Right", "2024-02-11", "sherif-hamza"],
  ["Seif", "Khaled", "u12", 8, "Midfielder", "Box-to-box Midfielder", "2015-10-08", "Both", "2023-09-03", "khaled-seif"],
  ["Malek", "Ashraf", "u12", 6, "Midfielder", "Holding Midfielder", "2015-12-19", "Right", "2025-01-15", "ashraf-malek"],
  ["Omar", "Mohamed", "u10", 9, "Forward", "Striker", "2018-06-02", "Left", "2026-01-10", "mohamed-adel"],
  ["Adam", "Wael", "u10", 5, "Defender", "Full Back", "2017-04-17", "Right", "2025-09-06", "wael-adam"],
  ["Karim", "Nabil", "u10", 11, "Midfielder", "Playmaker", "2017-02-25", "Right", "2025-02-01", "nabil-karim"],
  ["Yassin", "Amr", "u10", 1, "Goalkeeper", "Goalkeeper", "2017-08-11", "Right", "2025-09-06", "amr-yassin"],
  ["Zeyad", "Hany", "u8", 7, "Forward", "Forward", "2019-03-03", "Right", "2025-10-04", "hany-zeyad"],
  ["Taym", "Ahmed", "u8", 3, "Defender", "Defender", "2019-09-21", "Left", "2026-02-07", "ahmed-taym"],
  ["Mostafa", "Reda", "u14", 9, "Forward", "Striker", "2013-02-14", "Right", "2022-09-04", "reda-mostafa"],
  ["Nour Eldin", "Samy", "u14", 10, "Midfielder", "Attacking Midfielder", "2013-06-27", "Left", "2021-09-05", "samy-nour"],
  ["Ibrahim", "Fouad", "u14", 5, "Defender", "Centre Back", "2013-11-03", "Right", "2023-01-14", "fouad-ibrahim"],
  ["Marwan", "Gamal", "u14", 1, "Goalkeeper", "Goalkeeper", "2013-04-09", "Right", "2022-09-04", "gamal-marwan"],
  ["Hassan", "Magdy", "u16", 8, "Midfielder", "Central Midfielder", "2011-05-16", "Right", "2019-09-07", "magdy-hassan"],
  ["Belal", "Essam", "u16", 4, "Defender", "Centre Back", "2011-08-30", "Right", "2020-09-05", "essam-belal"],
  ["Abdelrahman", "Sayed", "u18", 9, "Forward", "Centre Forward", "2009-01-12", "Right", "2017-09-02", "sayed-abdelrahman"],
  ["Khaled", "Ramy", "u18", 6, "Midfielder", "Deep-lying Playmaker", "2009-07-07", "Both", "2018-09-01", "ramy-khaled"],
];

const teamBySlug = Object.fromEntries(teams.map((t) => [t.slug, t]));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const players: Player[] = PLAYER_SEEDS.map(([first, last, team, number, position, role, dob, foot, joined, parentKey]) => {
  const t = teamBySlug[team];
  const slug = slugify(`${first}-${last}`);
  const coachIds = [t.headCoachId, ...t.assistantCoachIds];
  if (position === "Goalkeeper" && !coachIds.includes(C("youssef-elmasry"))) coachIds.push(C("youssef-elmasry"));
  return {
    id: oid("pl", slug),
    slug,
    firstName: first,
    lastName: last,
    dob,
    number,
    position,
    role,
    foot,
    teamId: t.id,
    coachIds,
    parentIds: [oid("pa", parentKey)],
    programId: t.programId,
    joinedAt: joined,
    photo: undefined,
    status: "active",
    userId: oid("us", "player-" + slug),
  };
});

// Sibling discount (Omar's brother Ahmed is also at the academy).
players.find((p) => p.slug === "omar-mohamed")!.monthlyFee = 1150;

/** Demo sign-in phones: admin 01000000001, coaches 0100000001x, players 01000000101… */
const playerPhone = (i: number) => `01000000${101 + i}`;
const COACH_PHONES: Record<string, string> = {
  "karim-mostafa": "01000000011",
  "ahmed-hassan": "01000000012",
  "youssef-elmasry": "01000000013",
  "omar-fathy": "01000000014",
  "mahmoud-saleh": "01000000015",
};

/* ── Users & parents ──────────────────────────────────────────── */

const PARENT_NAMES: Record<string, [string, Parent["relationship"]]> = {
  "mohamed-adel": ["Mohamed Adel", "Father"],
  "tarek-ibrahim": ["Tarek Ibrahim", "Father"],
  "hossam-ali": ["Hossam Ali", "Father"],
  "sherif-hamza": ["Dina Sherif", "Mother"],
  "khaled-seif": ["Khaled Seif", "Father"],
  "ashraf-malek": ["Rania Ashraf", "Mother"],
  "wael-adam": ["Wael Adam", "Father"],
  "nabil-karim": ["Nabil Karim", "Father"],
  "amr-yassin": ["Mona Amr", "Mother"],
  "hany-zeyad": ["Hany Zeyad", "Father"],
  "ahmed-taym": ["Sara Ahmed", "Mother"],
  "reda-mostafa": ["Reda Mostafa", "Father"],
  "samy-nour": ["Samy Nour", "Father"],
  "fouad-ibrahim": ["Heba Fouad", "Mother"],
  "gamal-marwan": ["Gamal Marwan", "Father"],
  "magdy-hassan": ["Magdy Hassan", "Father"],
  "essam-belal": ["Essam Belal", "Guardian"],
  "sayed-abdelrahman": ["Sayed Abdelrahman", "Father"],
  "ramy-khaled": ["Nesma Ramy", "Mother"],
};

/** Guardians: contact records only (players sign in with their own accounts). */
export const parents: Parent[] = Object.entries(PARENT_NAMES).map(([key, [name, relationship]], i) => ({
  id: oid("pa", key),
  name,
  email: `${key.replace("-", ".")}@example.com`,
  phone: `012${String(10000000 + i * 7919123).slice(0, 8)}`,
  relationship,
  playerIds: players.filter((p) => p.parentIds.includes(oid("pa", key))).map((p) => p.id),
  joinedAt: players.find((p) => p.parentIds.includes(oid("pa", key)))!.joinedAt,
}));

export const users: User[] = [
  {
    id: oid("us", "admin"),
    role: "admin",
    phone: "01000000001",
    email: "admin@marinemada.academy",
    name: "Nadia Farouk",
    status: "active",
    createdAt: "2017-08-01T09:00:00+02:00",
    lastLoginAt: "2026-10-02T09:12:00+02:00",
  },
  ...coaches.map<User>((c) => ({
    id: c.userId,
    role: "coach",
    phone: COACH_PHONES[c.slug],
    email: `${c.slug.replace("-", ".")}@marinemada.academy`,
    name: c.name,
    avatar: c.photo,
    status: "active",
    createdAt: "2019-01-01T09:00:00+02:00",
  })),
  ...players.map<User>((p, i) => ({
    id: p.userId!,
    role: "player",
    phone: playerPhone(i),
    name: `${p.firstName} ${p.lastName}`,
    // one account still waiting for its first sign-in (invite link not used yet)
    status: i === 17 ? "invited" : "active",
    createdAt: p.joinedAt + "T10:00:00+02:00",
  })),
];

export const ids = { C, T, P, player: (slug: string) => oid("pl", slug), parent: (k: string) => oid("pa", k), user: (playerSlug: string) => oid("us", "player-" + playerSlug) };
