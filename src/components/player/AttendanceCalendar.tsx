import type { AttendanceRecord } from "@/types/domain";
import { cn } from "@/lib/cn";
import { getDict } from "@/i18n/server";

const STATUS_CLASS: Record<AttendanceRecord["status"], string> = {
  present: "bg-present text-white",
  absent: "bg-absent text-white",
  late: "bg-late text-white",
  excused: "bg-fg/25 text-fg",
};

/** Month grid: session days are coloured by status, rest days stay quiet. */
export async function AttendanceCalendar({ month, records, className, compact = false }: { month: string; records: AttendanceRecord[]; className?: string; compact?: boolean }) {
  const t = await getDict();
  const STATUS_LABEL = t.enums.attendance;
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 1) % 7; // weeks start Saturday (local football week)
  const byDay = new Map(records.map((r) => [Number(r.date.slice(8, 10)), r]));
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className={className}>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {t.portal.weekdaysShort.map((d) => (
          <span key={d} className="pb-2 text-center text-xs font-medium text-faint">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={"e" + i} />;
          const r = byDay.get(d);
          return (
            <span
              key={d}
              title={r ? `${month}-${String(d).padStart(2, "0")}: ${STATUS_LABEL[r.status]}${r.note ? ` — ${r.note}` : ""}` : undefined}
              className={cn(
                "grid aspect-square place-items-center font-mono tabular",
                compact ? "text-xs" : "text-xs sm:text-xs",
                r ? STATUS_CLASS[r.status] : "bg-fg/[0.04] text-faint",
              )}
            >
              {d}
              {r && <span className="sr-only">{STATUS_LABEL[r.status]}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export async function AttendanceLegend({ className }: { className?: string }) {
  const STATUS_LABEL = (await getDict()).enums.attendance;
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-fg-dim", className)}>
      {(["present", "absent", "late", "excused"] as const).map((s) => (
        <li key={s} className="flex items-center gap-2">
          <span className={cn("h-2.5 w-2.5", STATUS_CLASS[s].split(" ")[0])} />
          {STATUS_LABEL[s]}
        </li>
      ))}
    </ul>
  );
}
