import type { MediaItem, NewsArticle, Notification, RegistrationApplication } from "@/types/domain";
import { ids, parents } from "./core";
import { oid } from "./util";

/* ── News ─────────────────────────────────────────────────────── */

export const news: NewsArticle[] = [
  {
    id: oid("nw", "1"),
    slug: "u12-crowned-alexandria-youth-champions",
    title: "U12 crowned Alexandria Youth Champions — unbeaten",
    excerpt: "Five wins from five, fourteen goals and a trophy lifted under the lights. Inside the weekend our U12s will never forget.",
    category: "Tournament",
    date: "2026-09-13",
    author: "Marine Mada Media",
    image: "squad-photo",
    readMinutes: 4,
    featured: true,
    body: [
      { type: "p", text: "Our U12 squad are the 2026 Alexandria Youth Champions. Across three days at the Alexandria Stadium Complex, Karim Mostafa's side won all five matches, scored fourteen goals and conceded only two." },
      { type: "h2", text: "A squad, not a star" },
      { type: "p", text: "Nine different players found the net during the tournament — the clearest sign that the possession-based 3-3-2 the group has trained since February has become second nature." },
      { type: "quote", text: "I told the boys before the final: enjoy it, you've already done the work. They played with freedom and with each other. That's what I'm proudest of. — Karim Mostafa" },
      { type: "p", text: "Ahmed Mohamed finished as joint top scorer with four goals, while goalkeeper Hamza Sherif kept three clean sheets." },
      { type: "h2", text: "What's next" },
      { type: "p", text: "The squad returns to league action against Olympic Club before heading into the Alexandria Autumn Invitational in late October." },
    ],
  },
  {
    id: oid("nw", "2"),
    slug: "late-winner-sends-u18-into-cup-quarter-finals",
    title: "Last-minute winner sends U18 into the Senior Youth Cup quarter-finals",
    excerpt: "Abdelrahman Sayed's 89th-minute header completed a brace against Pharco FC's U19 side.",
    category: "Match Report",
    date: "2026-09-13",
    author: "Marine Mada Media",
    image: "senior-match",
    readMinutes: 3,
    body: [
      { type: "p", text: "The Elite squad produced their most complete performance of the season to beat a professional club's U19 side 3–2 under the Main Pitch floodlights." },
      { type: "p", text: "Abdelrahman Sayed opened the scoring with a near-post finish, Khaled Ramy restored the lead from the edge of the box, and Sayed rose highest at the back post to win it at the death." },
      { type: "quote", text: "This is exactly the level we want our Elite players exposed to. They belonged on that pitch. — Ahmed Hassan" },
    ],
  },
  {
    id: oid("nw", "3"),
    slug: "new-performance-gym-opens",
    title: "New Performance Gym opens for Advanced & Elite squads",
    excerpt: "A dedicated strength & conditioning space designed around safe, age-appropriate youth athletic development.",
    category: "Academy",
    date: "2026-09-01",
    author: "Academy Office",
    image: "hurdles",
    readMinutes: 3,
    body: [
      { type: "p", text: "The new Performance Gym is now open for U14, U16 and U18 players. The space was designed with our S&C coach Omar Fathy around movement quality first — load second." },
      { type: "h2", text: "Built for growing athletes" },
      { type: "p", text: "Every program is individualised and monitored, with particular care around growth spurts. Parents can follow progress in the physical pillar of the monthly assessment." },
    ],
  },
  {
    id: oid("nw", "4"),
    slug: "ahmed-mohamed-most-improved-player",
    title: "From trialist to champion: Ahmed Mohamed's first nine months",
    excerpt: "A look inside the development data behind one of the fastest progressions our U12 coaches have seen.",
    category: "Achievement",
    date: "2026-09-20",
    author: "Marine Mada Media",
    image: "duel",
    readMinutes: 5,
    body: [
      { type: "p", text: "When Ahmed joined in January, his dribbling stood out immediately. Nine months and eight assessments later, his ball control has risen by more than twenty points." },
      { type: "p", text: "Shared with permission from Ahmed's family, his journey shows exactly how our development platform connects coaches, players and parents around clear, measurable goals." },
    ],
  },
  {
    id: oid("nw", "5"),
    slug: "autumn-invitational-squads-announced",
    title: "Autumn Invitational: U12 & U14 squads announced",
    excerpt: "Sixteen academies, three days, one trophy. Squad lists and travel details for parents.",
    category: "Event",
    date: "2026-09-29",
    author: "Academy Office",
    image: "stand",
    readMinutes: 2,
    body: [
      { type: "p", text: "Our U12 and U14 squads will compete in the Alexandria Autumn Invitational from 23–25 October at Smouha Sports City." },
      { type: "p", text: "Parents of selected players will find the full schedule in the Parent Portal. Transport leaves the academy at 7:30 AM on each matchday." },
    ],
  },
  {
    id: oid("nw", "6"),
    slug: "parents-open-day-october",
    title: "Parents' Open Day — 16 October",
    excerpt: "Watch a full session, meet the coaches and see how our assessments work.",
    category: "Event",
    date: "2026-09-24",
    author: "Academy Office",
    image: "team-talk",
    readMinutes: 2,
    body: [
      { type: "p", text: "Join us on Friday 16 October for an open training morning. Coaches will walk parents through how sessions are planned and how monthly assessments are built." },
    ],
  },
];

/* ── Media ────────────────────────────────────────────────────── */

const AHMED = ids.player("ahmed-mohamed");
const OMAR = ids.player("omar-mohamed");

type M = Omit<MediaItem, "id">;
const mediaSeeds: M[] = [
  // public gallery
  { type: "video", src: "drills", title: "Speed & finishing circuit", category: "training", visibility: "public", playerIds: [], date: "2026-09-21", orientation: "portrait" },
  { type: "image", src: "squad-photo", title: "Tournament day squad", category: "tournaments", visibility: "public", playerIds: [], date: "2026-09-12", orientation: "landscape" },
  { type: "image", src: "sprint", title: "Chasing the second ball", category: "matchday", visibility: "public", playerIds: [], date: "2026-08-29", orientation: "portrait" },
  { type: "video", src: "matchday-drums", title: "Matchday atmosphere", category: "matchday", visibility: "public", playerIds: [], date: "2026-09-12", orientation: "landscape" },
  { type: "image", src: "team-talk", title: "Half-time team talk", category: "behind-the-scenes", visibility: "public", playerIds: [], date: "2026-09-19", orientation: "landscape" },
  { type: "video", src: "strength", title: "Strength block — U14", category: "training", visibility: "public", playerIds: [], date: "2026-09-15", orientation: "portrait" },
  { type: "image", src: "duel", title: "One-on-one", category: "matchday", visibility: "public", playerIds: [], date: "2026-09-26", orientation: "portrait" },
  { type: "video", src: "tournament-lineup", title: "Awaiting kick-off", category: "tournaments", visibility: "public", playerIds: [], date: "2026-09-10", orientation: "landscape" },
  { type: "image", src: "locker-room", title: "Dressing room, before the final", category: "behind-the-scenes", visibility: "public", playerIds: [], date: "2026-09-12", orientation: "portrait" },
  { type: "video", src: "tactics-class", title: "Tactics classroom", category: "behind-the-scenes", visibility: "public", playerIds: [], date: "2026-08-14", orientation: "landscape" },
  { type: "image", src: "indoor-drill", title: "Ball mastery indoors", category: "training", visibility: "public", playerIds: [], date: "2026-08-02", orientation: "square" },
  { type: "image", src: "goalkeeper", title: "Playing out from the back", category: "training", visibility: "public", playerIds: [], date: "2026-09-08", orientation: "portrait" },
  { type: "video", src: "team-trip", title: "Summer camp trip", category: "behind-the-scenes", visibility: "public", playerIds: [], date: "2026-07-18", orientation: "portrait" },
  { type: "image", src: "senior-match", title: "Elite squad under pressure", category: "matchday", visibility: "public", playerIds: [], date: "2026-09-12", orientation: "square" },
  { type: "image", src: "coach-watching", title: "Eyes on the drill", category: "training", visibility: "public", playerIds: [], date: "2026-09-02", orientation: "square" },
  { type: "video", src: "fitness", title: "Core & mobility", category: "training", visibility: "public", playerIds: [], date: "2026-08-25", orientation: "portrait" },
  { type: "image", src: "stand", title: "The stand at sunset", category: "behind-the-scenes", visibility: "public", playerIds: [], date: "2026-06-30", orientation: "portrait" },
  // private — linked to players
  { type: "video", src: "drills-2", title: "Ahmed — finishing session", category: "training", visibility: "private", playerIds: [AHMED], teamId: ids.T("u12"), date: "2026-09-23", orientation: "portrait" },
  { type: "image", src: "duel", title: "Ahmed vs ZED Academy", category: "matchday", visibility: "private", playerIds: [AHMED], teamId: ids.T("u12"), date: "2026-09-26", orientation: "portrait" },
  { type: "image", src: "sprint", title: "U12 vs Smouha — 3–1", category: "matchday", visibility: "private", playerIds: [AHMED], teamId: ids.T("u12"), date: "2026-08-29", orientation: "portrait" },
  { type: "video", src: "drills", title: "Match highlights — U12 vs Smouha", category: "matchday", visibility: "private", playerIds: [AHMED], teamId: ids.T("u12"), date: "2026-08-29", orientation: "portrait" },
  { type: "image", src: "squad-photo", title: "Champions — team photo", category: "tournaments", visibility: "private", playerIds: [AHMED], teamId: ids.T("u12"), date: "2026-09-12", orientation: "landscape" },
  { type: "image", src: "agility-ladder", title: "Agility testing — September", category: "training", visibility: "private", playerIds: [AHMED], teamId: ids.T("u12"), date: "2026-09-14", orientation: "portrait" },
  { type: "image", src: "drill-green", title: "Omar — footwork drill", category: "training", visibility: "private", playerIds: [OMAR], teamId: ids.T("u10"), date: "2026-09-17", orientation: "portrait" },
  { type: "video", src: "fitness", title: "U10 warm-up routine", category: "training", visibility: "private", playerIds: [OMAR], teamId: ids.T("u10"), date: "2026-09-08", orientation: "portrait" },
  { type: "image", src: "bench-kids", title: "U10 matchday bench", category: "matchday", visibility: "private", playerIds: [OMAR], teamId: ids.T("u10"), date: "2026-09-20", orientation: "portrait" },
  { type: "image", src: "senior-match", title: "Mostafa — striker unit", category: "training", visibility: "private", playerIds: [ids.player("mostafa-reda")], teamId: ids.T("u14"), date: "2026-09-20", orientation: "square" },
];

export const media: MediaItem[] = mediaSeeds.map((m, i) => ({ ...m, id: oid("md", m.src + i) }));

/* ── Notifications ────────────────────────────────────────────── */

const DAD = ids.user("ahmed-mohamed"); // the demo player's account
const OMAR_USER = ids.user("omar-mohamed");

export const notifications: Notification[] = [
  { id: oid("nt", "1"), kind: "training", title: "Training tomorrow at 6 PM", body: "U12 Technical session · Field A · Bring both boots — we'll be on grass.", createdAt: "2026-10-02T12:00:00+03:00", audience: { type: "team", teamId: ids.T("u12") }, readBy: [], href: "/portal/schedule" },
  { id: oid("nt", "2"), kind: "assessment", title: "New assessment available", body: "Ahmed's September assessment has been published. Technical +6, Tactical +8.", createdAt: "2026-09-28T20:15:00+03:00", audience: { type: "player", playerId: AHMED }, readBy: [], href: "/portal/development" },
  { id: oid("nt", "3"), kind: "feedback", title: "Coach added new feedback", body: "Karim Mostafa left feedback on Ahmed's September assessment.", createdAt: "2026-09-28T20:16:00+03:00", audience: { type: "player", playerId: AHMED }, readBy: [], href: "/portal/feedback" },
  { id: oid("nt", "4"), kind: "match", title: "Match schedule changed", body: "U12 vs Al Ittihad moves to Saturday 10 Oct at 4:00 PM (was 6:00 PM).", createdAt: "2026-09-27T10:00:00+03:00", audience: { type: "team", teamId: ids.T("u12") }, readBy: [DAD], href: "/portal/matches" },
  { id: oid("nt", "5"), kind: "assessment", title: "New assessment available", body: "Omar's September assessment has been published.", createdAt: "2026-09-27T19:00:00+03:00", audience: { type: "player", playerId: OMAR }, readBy: [OMAR_USER], href: "/portal/development" },
  { id: oid("nt", "6"), kind: "media", title: "New photos from Saturday", body: "12 new photos from U12 vs ZED Academy are in Ahmed's media.", createdAt: "2026-09-27T09:30:00+03:00", audience: { type: "player", playerId: AHMED }, readBy: [DAD], href: "/portal/media" },
  { id: oid("nt", "7"), kind: "announcement", title: "Academy closed on 6 October", body: "No sessions on Tuesday 6 October (Armed Forces Day). Sessions resume Wednesday.", createdAt: "2026-09-25T14:00:00+03:00", audience: { type: "all" }, readBy: [DAD] },
  { id: oid("nt", "8"), kind: "announcement", title: "Parents' Open Day — 16 October", body: "Watch a full session and meet the coaching staff. Register your attendance at reception.", createdAt: "2026-09-24T11:00:00+03:00", audience: { type: "all" }, readBy: [DAD], href: "/news/parents-open-day-october" },
  { id: oid("nt", "9"), kind: "training", title: "Session moved: Monday Fitness", body: "Monday's U12 fitness session moves from 6 PM to 7 PM on Field B.", createdAt: "2026-09-20T09:00:00+03:00", audience: { type: "team", teamId: ids.T("u12") }, readBy: [DAD] },
  { id: oid("nt", "10"), kind: "match", title: "Result: U10 4–0 Sporting Academy", body: "Omar scored twice and was named player of the match!", createdAt: "2026-09-20T12:30:00+03:00", audience: { type: "team", teamId: ids.T("u10") }, readBy: [DAD], href: "/matches/u10-vs-sporting-academy-2026-09-20" },
];

/* ── Registration applications ────────────────────────────────── */

export const registrations: RegistrationApplication[] = [
  { id: oid("rg", "1"), createdAt: "2026-10-02T11:20:00+03:00", status: "new", phone: "01002214410", parent: { name: "Ayman Lotfy", email: "ayman.lotfy@example.com", phone: "01002214411", relationship: "Father" }, child: { firstName: "Hamza", lastName: "Ayman", dob: "2016-05-12", position: "Midfielder", experience: "School team" }, programId: ids.P("development"), preferredSlot: "group-a" },
  { id: oid("rg", "2"), createdAt: "2026-10-01T19:02:00+03:00", status: "new", phone: "01118702231", parent: { name: "Reem Hassan", email: "reem.h@example.com", phone: "01118702232", relationship: "Mother" }, child: { firstName: "Laila", lastName: "Mahmoud", dob: "2019-02-03", experience: "None" }, programId: ids.P("grassroots"), preferredSlot: "group-b" },
  { id: oid("rg", "3"), createdAt: "2026-09-30T16:44:00+03:00", status: "contacted", phone: "01225549087", parent: { name: "Sherif Kamal", phone: "01225549088", relationship: "Father" }, child: { firstName: "Yahia", lastName: "Sherif", dob: "2012-09-19", position: "Defender", club: "Sporting Club U14" }, programId: ids.P("advanced"), preferredSlot: "group-a" },
  { id: oid("rg", "4"), createdAt: "2026-09-29T10:15:00+03:00", status: "contacted", phone: "01093321178", parent: { name: "Mai Fathy", email: "mai.fathy@example.com", phone: "01093321179", relationship: "Mother" }, child: { firstName: "Ziad", lastName: "Osama", dob: "2015-11-27", position: "Goalkeeper" }, programId: ids.P("development"), preferredSlot: "group-b" },
  { id: oid("rg", "6"), createdAt: "2026-09-22T18:05:00+03:00", status: "declined", phone: "01154409821", parent: { name: "Noha Adel", email: "noha.adel@example.com", phone: "01154409822", relationship: "Mother" }, child: { firstName: "Selim", lastName: "Wael", dob: "2014-01-30", position: "Midfielder" }, programId: ids.P("advanced"), notes: "Requested weekday mornings only — not available." },
];

export { parents };
