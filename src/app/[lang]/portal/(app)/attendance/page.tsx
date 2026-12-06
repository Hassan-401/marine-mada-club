import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { Card, PageHeader, Stat } from "@/components/dashboard/ui";
import { Ring } from "@/components/charts/Ring";
import { AttendanceCalendar, AttendanceLegend } from "@/components/player/AttendanceCalendar";
import { tf } from "@/i18n/config";
import { getDict, getI18n } from "@/i18n/server";
import { attendanceByMonth } from "@/lib/stats";
import { fmt } from "@/lib/time";
import { cn } from "@/lib/cn";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.attendance };
}

export default async function AttendancePage() {
  const [{ locale, t }, { session, child }] = await Promise.all([getI18n(), getPlayerContext()]);
  const d = await childData(session, child.id);
  const A = t.portal.attendance;
  const S = t.enums.attendance;
  const months = attendanceByMonth(d.attendance);
  const s = d.attendanceSeason;
  const notes = d.attendance.filter((a) => a.status !== "present").slice(0, 8);

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow={`${child.firstName} · ${d.team.name}`} title={A.title} description={A.desc} />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card title={A.overview} icon="chart" className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-8">
            <Ring value={s.rate} size={140} color="var(--color-present)" sub={A.season} />
            <div className="grid flex-1 grid-cols-2 gap-5">
              <Stat label={S.present} value={<span className="text-present">{s.present}</span>} />
              <Stat label={S.late} value={<span className="text-late">{s.late}</span>} />
              <Stat label={S.absent} value={<span className="text-absent">{s.absent}</span>} />
              <Stat label={S.excused} value={s.excused} />
            </div>
          </div>
          <AttendanceLegend className="mt-6" />
        </Card>

        <Card title={A.monthly} icon="trend" className="lg:col-span-7">
          <ul className="flex h-44 items-end gap-2 sm:gap-3" aria-label={A.monthlyAria}>
            {[...months].reverse().map((m) => (
              <li key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="font-mono text-xs tabular">{m.rate}%</span>
                <span className={cn("w-full max-w-12", m.rate >= 90 ? "bg-present" : m.rate >= 75 ? "bg-late" : "bg-absent")} style={{ height: `${Math.max(6, m.rate)}%` }} />
                <span className="font-mono text-xs uppercase text-mute">{fmt(m.month + "-15", { month: "short" }, locale)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {months.slice(0, 6).map((m) => (
          <Card key={m.month} title={fmt(m.month + "-15", { month: "long", year: "numeric" }, locale)} action={<span className={cn("font-mono text-xs", m.rate >= 90 ? "text-present" : m.rate >= 75 ? "text-late" : "text-absent")}>{m.rate}%</span>}>
            <AttendanceCalendar month={m.month} records={m.records} compact />
            <p className="mt-4 flex gap-4 text-xs font-medium text-mute">
              <span>{tf(t.portal.home.present, { n: m.present })}</span>
              <span>{tf(t.portal.home.absent, { n: m.absent })}</span>
              <span>{tf(t.portal.home.late, { n: m.late })}</span>
            </p>
          </Card>
        ))}
      </div>

      <Card title={A.notes} icon="message" className="mt-4">
        {notes.length ? (
          <ul className="divide-y divide-fg/[0.06]">
            {notes.map((n) => (
              <li key={n.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span>{fmt(n.date, { weekday: "short", day: "numeric", month: "short" }, locale)}</span>
                <span className={cn("font-mono text-xs uppercase", n.status === "absent" ? "text-absent" : n.status === "late" ? "text-late" : "text-mute")}>{S[n.status]}</span>
                <span className="flex-1 text-end text-mute">{n.note ?? "—"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-mute">{A.perfect}</p>
        )}
      </Card>
    </div>
  );
}
