import { SKILLS, type Assessment, type AttendanceRecord, type SkillCategory } from "@/types/domain";

export const CATEGORIES = Object.keys(SKILLS) as SkillCategory[];

export function categoryScore(scores: Record<string, number>, cat: SkillCategory) {
  const keys = SKILLS[cat].map((s) => s.key);
  return Math.round(keys.reduce((a, k) => a + (scores[k] ?? 0), 0) / keys.length);
}

export function overall(scores: Record<string, number>) {
  return Math.round(CATEGORIES.reduce((a, c) => a + categoryScore(scores, c), 0) / CATEGORIES.length);
}

export function categorySeries(assessments: Assessment[]) {
  const sorted = [...assessments].sort((a, b) => a.date.localeCompare(b.date));
  return CATEGORIES.map((cat) => ({
    category: cat,
    points: sorted.map((a) => ({ date: a.date, label: a.period.split(" ")[0].slice(0, 3), value: categoryScore(a.scores, cat) })),
  }));
}

export function compareLatest(assessments: Assessment[]) {
  const sorted = [...assessments].sort((a, b) => a.date.localeCompare(b.date));
  const cur = sorted.at(-1);
  const prev = sorted.at(-2);
  if (!cur) return null;
  return {
    current: cur,
    previous: prev,
    categories: CATEGORIES.map((cat) => ({
      category: cat,
      from: prev ? categoryScore(prev.scores, cat) : categoryScore(cur.scores, cat),
      to: categoryScore(cur.scores, cat),
    })),
    overallFrom: prev ? overall(prev.scores) : overall(cur.scores),
    overallTo: overall(cur.scores),
  };
}

export function improvementPct(from: number, to: number) {
  if (!from) return 0;
  return Math.round(((to - from) / from) * 100);
}

export function attendanceSummary(records: AttendanceRecord[]) {
  const present = records.filter((r) => r.status === "present").length;
  const late = records.filter((r) => r.status === "late").length;
  const absent = records.filter((r) => r.status === "absent").length;
  const excused = records.filter((r) => r.status === "excused").length;
  const total = records.length;
  const rate = total ? Math.round(((present + late) / total) * 100) : 0;
  return { present, late, absent, excused, total, rate };
}

export function attendanceByMonth(records: AttendanceRecord[]) {
  const map = new Map<string, AttendanceRecord[]>();
  for (const r of records) {
    const k = r.date.slice(0, 7);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(r);
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, recs]) => ({ month, records: recs.sort((a, b) => a.date.localeCompare(b.date)), ...attendanceSummary(recs) }));
}
