"use client";

import { useMemo, useState } from "react";
import type { CalendarEvent } from "@/types/domain";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { downloadIcs } from "@/lib/calendar";
import { fmt, fmtTime, relativeDay } from "@/lib/time";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import type { SessionType } from "@/types/domain";
import { cn } from "@/lib/cn";

const KINDS: { key: CalendarEvent["kind"]; icon: IconName; color: string }[] = [
  { key: "training", icon: "whistle", color: "#2f6fb3" },
  { key: "match", icon: "ball", color: "#7a1527" },
  { key: "tournament", icon: "trophy", color: "#b48a4c" },
  { key: "event", icon: "star", color: "#1c9a58" },
  { key: "holiday", icon: "flag", color: "#d0303d" },
];

export function ScheduleList({ events, childName }: { events: CalendarEvent[]; childName: string }) {
  const t = useDict();
  const locale = useLocale();
  const time = (iso: string) => fmtTime(iso.slice(11, 16), locale);
  /** training/match titles are composed here so they follow the UI language */
  const titleOf = (e: CalendarEvent) =>
    e.kind === "training" ? tf(t.portal.calendar.training, { type: t.enums.sessionType[e.title as SessionType] ?? e.title }) : e.kind === "match" ? tf(t.portal.calendar.vs, { opponent: e.title }) : e.title;
  const [active, setActive] = useState<Set<CalendarEvent["kind"]>>(new Set(KINDS.map((k) => k.key)));
  const [limit, setLimit] = useState(24);

  const shown = useMemo(() => events.filter((e) => active.has(e.kind)), [events, active]);
  const grouped = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of shown.slice(0, limit)) {
      const k = e.start.slice(0, 10);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return [...map.entries()];
  }, [shown, limit]);

  const toggle = (k: CalendarEvent["kind"]) =>
    setActive((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const exportAll = () =>
    downloadIcs(
      shown.map((e) => ({ title: `${childName}: ${titleOf(e)}`, start: e.start.slice(0, 19), end: e.end.slice(0, 19), location: e.location, details: e.detail, uid: e.id })),
      "marine-mada-schedule.ics",
    );

  return (
    <div>
      <div data-dash className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none md:mx-0 md:px-0" role="group" aria-label={t.portal.schedule.filter}>
          {KINDS.map((k) => {
            const on = active.has(k.key);
            return (
              <button key={k.key} type="button" aria-pressed={on} onClick={() => toggle(k.key)} className={cn("flex shrink-0 items-center gap-2 border px-3 py-2 text-xs font-medium transition-colors", on ? "border-fg/30 text-fg" : "border-fg/10 text-faint")}>
                <span className="h-2 w-2" style={{ background: on ? k.color : "transparent", outline: `1px solid ${k.color}` }} />
                {t.enums.calendarKind[k.key]}
              </button>
            );
          })}
        </div>
        <Button variant="outline" size="sm" iconLeft="download" onClick={exportAll}>
          {t.portal.schedule.exportAll}
        </Button>
      </div>

      <ol className="flex flex-col gap-6">
        {grouped.map(([date, list]) => (
          <li key={date} data-dash className="grid gap-3 md:grid-cols-[160px_1fr] md:gap-6">
            <div className="md:sticky md:top-24 md:self-start">
              <p className="font-display text-3xl rtl:text-2xl">{relativeDay(date, locale)}</p>
              <p className="text-xs font-medium text-mute">{fmt(date, { weekday: "long", day: "numeric", month: "long" }, locale)}</p>
            </div>
            <ul className="flex flex-col gap-2">
              {list.map((e) => {
                const k = KINDS.find((x) => x.key === e.kind)!;
                const allDay = e.kind === "holiday";
                return (
                  <li key={e.id} className="relative grid grid-cols-[auto_1fr] gap-4 border border-fg/10 bg-paper-850 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
                    <span className="absolute inset-y-0 start-0 w-0.5" style={{ background: k.color }} />
                    <span className="grid h-10 w-10 place-items-center bg-fg/[0.04]" style={{ color: k.color }}>
                      <Icon name={k.icon} size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-wide text-sm">{titleOf(e)}</p>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
                        {!allDay && (
                          <span className="flex items-center gap-1">
                            <Icon name="clock" size={12} />
                            {e.kind === "tournament" ? `${fmt(e.start, { day: "numeric", month: "short" }, locale)} – ${fmt(e.end, { day: "numeric", month: "short" }, locale)}` : `${time(e.start)} – ${time(e.end)}`}
                          </span>
                        )}
                        {e.location && (
                          <span className="flex items-center gap-1">
                            <Icon name="pin" size={12} />
                            {e.location}
                          </span>
                        )}
                        {e.detail && <span className="w-full truncate sm:w-auto">{e.detail}</span>}
                      </p>
                    </div>
                    {!allDay && (
                      <div className="col-span-2 sm:col-span-1">
                        <AddToCalendar compact item={{ title: `${childName}: ${titleOf(e)}`, start: e.start.slice(0, 19), end: e.end.slice(0, 19), location: e.location, details: e.detail, uid: e.id }} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
      {shown.length > limit && (
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 24)}>
            {t.portal.schedule.showMore}
          </Button>
        </div>
      )}
    </div>
  );
}
