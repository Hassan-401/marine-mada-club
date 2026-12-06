import { site } from "./site";

export type CalItem = { title: string; start: string; end: string; location?: string; details?: string; uid?: string };

const stamp = (iso: string) => {
  // Treat naive local times as Africa/Cairo wall-clock; Google & ICS accept floating local time.
  const d = iso.replace(/[-:]/g, "").replace(/\.\d+/, "");
  return d.length >= 15 ? d.slice(0, 15) : d;
};

export function googleCalendarUrl(e: CalItem) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(e.start)}/${stamp(e.end)}`,
    details: e.details ?? "",
    location: e.location ? `${e.location}, ${site.address.city}` : "",
    ctz: "Africa/Cairo",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** RFC 5545 calendar file (Apple Calendar / Outlook). */
export function icsFile(items: CalItem[], recurringWeekly = false) {
  const esc = (s: string) => s.replace(/[,;\\]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Marine Mada//Academy//EN", "CALSCALE:GREGORIAN"];
  for (const e of items) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid ?? Math.random().toString(36).slice(2)}@marinemadasc.com`,
      `DTSTAMP:${stamp(new Date().toISOString())}Z`,
      `DTSTART;TZID=Africa/Cairo:${stamp(e.start)}`,
      `DTEND;TZID=Africa/Cairo:${stamp(e.end)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.location ? [`LOCATION:${esc(e.location + ", " + site.address.city)}`] : []),
      ...(e.details ? [`DESCRIPTION:${esc(e.details)}`] : []),
      ...(recurringWeekly ? ["RRULE:FREQ=WEEKLY"] : []),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(items: CalItem[], filename: string, recurringWeekly = false) {
  const blob = new Blob([icsFile(items, recurringWeekly)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
