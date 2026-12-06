"use client";

import { useEffect, useRef, useState } from "react";
import { downloadIcs, googleCalendarUrl, type CalItem } from "@/lib/calendar";
import { Icon } from "./Icon";
import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

/** Small popover: Google Calendar link or .ics download (Apple / Outlook). */
export function AddToCalendar({ item, recurring = false, className, compact = false }: { item: CalItem; recurring?: boolean; className?: string; compact?: boolean }) {
  const t = useDict();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "inline-flex items-center gap-1.5 font-medium transition-colors hover:text-accent",
          compact ? "text-xs text-fg-dim" : "h-9 rounded-full border border-fg/15 px-4 text-sm text-fg-dim hover:border-fg/40",
        )}
      >
        <Icon name="calendar" size={14} />
        {t.common.addToCalendar}
      </button>
      {open && (
        <div className="absolute bottom-full start-0 z-30 mb-2 w-56 overflow-hidden rounded-xl border border-fg/10 bg-paper-850 p-1 shadow-xl" role="menu">
          <a role="menuitem" href={googleCalendarUrl(item)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-fg/5" onClick={() => setOpen(false)}>
            <Icon name="globe" size={15} /> {t.common.googleCalendar}
          </a>
          <button
            role="menuitem"
            type="button"
            className="flex w-full items-center gap-3 px-3 py-2.5 text-start text-sm hover:bg-fg/5"
            onClick={() => {
              downloadIcs([item], `${(item.uid ?? "event").replace(/[^A-Za-z0-9]+/g, "-")}.ics`, recurring);
              setOpen(false);
            }}
          >
            <Icon name="download" size={15} /> {t.common.icsCalendar}
          </button>
        </div>
      )}
    </div>
  );
}
