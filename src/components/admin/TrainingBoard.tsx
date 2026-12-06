"use client";

import { useMemo, useState, useTransition } from "react";
import type { AttendanceStatus, TrainingSession } from "@/types/domain";
import { saveAttendance, saveRecord } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { Drawer } from "@/components/dashboard/Drawer";
import { EntityForm, type FormValues } from "@/components/dashboard/EntityForm";
import { StatusPill } from "@/components/dashboard/DataTable";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { fmt, fmtTime, relativeDay, today } from "@/lib/time";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { useErr } from "@/components/dashboard/useErr";

type Team = { id: string; ageGroup: string; color: string };
type RosterPlayer = { id: string; name: string; number: number; position: string; teamId: string };

const STATES: { key: AttendanceStatus; cls: string }[] = [
  { key: "present", cls: "bg-present text-white border-present" },
  { key: "late", cls: "bg-late text-white border-late" },
  { key: "absent", cls: "bg-absent text-white border-absent" },
  { key: "excused", cls: "bg-fg/30 text-fg border-fg/30" },
];

export function TrainingBoard({ sessions: initialSessions, teams, roster, marks: initialMarks, initialSession, canCreateFor }: { sessions: TrainingSession[]; teams: Team[]; roster: RosterPlayer[]; marks: Record<string, Record<string, AttendanceStatus>>; initialSession?: string; canCreateFor: string[] }) {
  const dict = useDict();
  const locale = useLocale();
  const errText = useErr();
  const T = dict.admin.training;
  const TYPE = dict.enums.sessionType;
  const [sessions, setSessions] = useState(initialSessions);
  const [marks, setMarks] = useState(initialMarks);
  const [teamFilter, setTeamFilter] = useState("");
  const [range, setRange] = useState<"upcoming" | "past">(initialSession && initialSessions.find((s) => s.id === initialSession)?.date && initialSessions.find((s) => s.id === initialSession)!.date < today() ? "past" : "upcoming");
  const [selected, setSelected] = useState<string | null>(initialSession ?? null);
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>(() => {
    const s = initialSessions.find((x) => x.id === initialSession);
    if (!s) return {};
    const existing = initialMarks[s.id] ?? {};
    return Object.fromEntries(roster.filter((p) => p.teamId === s.teamId).map((p) => [p.id, existing[p.id] ?? "present"]));
  });
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const toast = useToast();
  const t = today();

  const team = (id: string) => teams.find((x) => x.id === id)!;
  const list = useMemo(
    () =>
      sessions
        .filter((s) => (!teamFilter || s.teamId === teamFilter) && (range === "upcoming" ? s.date >= t : s.date < t))
        .sort((a, b) => (range === "upcoming" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)))
        .slice(0, 40),
    [sessions, teamFilter, range, t],
  );
  const session = sessions.find((s) => s.id === selected) ?? null;
  const players = session ? roster.filter((p) => p.teamId === session.teamId) : [];

  const openSession = (id: string) => {
    setSelected(id);
    const s = sessions.find((x) => x.id === id)!;
    const existing = marks[id] ?? {};
    setDraft(Object.fromEntries(roster.filter((p) => p.teamId === s.teamId).map((p) => [p.id, existing[p.id] ?? "present"])));
  };

  const save = () =>
    start(async () => {
      if (!session) return;
      const res = await saveAttendance({ sessionId: session.id, marks: draft });
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? dict.dash.errors.couldNotSave });
      setMarks((m) => ({ ...m, [session.id]: draft }));
      setSessions((ss) => ss.map((s) => (s.id === session.id ? { ...s, status: "completed" } : s)));
      const c = Object.values(draft);
      toast({ tone: "success", title: T.saved, body: tf(T.savedBody, { p: c.filter((x) => x === "present").length, l: c.filter((x) => x === "late").length, a: c.filter((x) => x === "absent").length }) });
      setSelected(null);
    });

  const create = () =>
    start(async () => {
      const res = await saveRecord("session", form);
      if (!res.ok) {
        if (res.errors) setErrors(res.errors);
        return toast({ tone: "error", title: errText(res.error) ?? dict.dash.fixFields });
      }
      const s: TrainingSession = { id: res.id, teamId: form.teamId as string, coachId: "", date: form.date as string, start: form.start as string, end: form.end as string, location: form.location as string, type: form.type as TrainingSession["type"], focus: (form.focus as string) || "", status: "scheduled" };
      setSessions((ss) => [...ss, s]);
      setCreating(false);
      setRange(s.date >= t ? "upcoming" : "past");
      toast({ tone: "success", title: T.created, body: tf(T.createdBody, { team: team(s.teamId).ageGroup, type: TYPE[s.type], when: `${relativeDay(s.date, locale)} ${fmtTime(s.start, locale)}` }) });
    });

  const counts = STATES.map((st) => ({ ...st, n: Object.values(draft).filter((v) => v === st.key).length }));

  return (
    <>
      <div data-dash className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <div className="flex border border-fg/15 p-1" role="tablist" aria-label={T.range}>
            {(["upcoming", "past"] as const).map((r) => (
              <button key={r} role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={cn("px-4 py-2 text-xs font-medium", range === r ? "bg-fg text-paper-950" : "text-fg-dim")}>
                {r === "upcoming" ? T.upcoming : T.past}
              </button>
            ))}
          </div>
          <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} aria-label={dict.admin.f.team} className="h-11 border border-fg/15 bg-paper-900 px-3 text-xs font-medium">
            <option value="">{T.allTeams}</option>
            {teams.map((tm) => (
              <option key={tm.id} value={tm.id}>
                {tm.ageGroup}
              </option>
            ))}
          </select>
        </div>
        <Button
          iconLeft="plus"
          onClick={() => {
            setForm({ teamId: canCreateFor[0] ?? "", date: t, start: "18:00", end: "19:30", location: "", type: "Technical", focus: "" });
            setErrors({});
            setCreating(true);
          }}
        >
          {T.create}
        </Button>
      </div>

      <ul className="flex flex-col gap-2">
        {list.map((s) => {
          const tm = team(s.teamId);
          const m = marks[s.id];
          const taken = !!m && Object.keys(m).length > 0;
          const present = taken ? Object.values(m).filter((v) => v === "present" || v === "late").length : 0;
          return (
            <li key={s.id} data-dash>
              <button type="button" onClick={() => openSession(s.id)} className="grid w-full grid-cols-[56px_1fr_auto] items-center gap-4 border border-fg/10 bg-paper-900 p-3 text-start transition-colors hover:border-fg/25 sm:grid-cols-[64px_140px_1fr_auto_auto] sm:p-4">
                <span className="grid h-12 place-items-center font-display text-xl" style={{ background: tm.color + "1f", color: tm.color }}>
                  {tm.ageGroup}
                </span>
                <span className="max-sm:hidden">
                  <span className="block font-wide text-sm">{relativeDay(s.date, locale)}</span>
                  <span className="text-xs font-medium text-mute">{fmt(s.date, { day: "numeric", month: "short" }, locale)}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm">
                    {TYPE[s.type]} <span className="text-mute">· {s.focus}</span>
                  </span>
                  <span className="block text-xs font-medium text-mute">
                    <span className="sm:hidden">{relativeDay(s.date, locale)} · </span>
                    {fmtTime(s.start, locale)}–{fmtTime(s.end, locale)} · {s.location}
                  </span>
                </span>
                <span className="max-sm:hidden">{taken ? <span className="font-mono text-xs text-present">{tf(T.attended, { a: present, b: Object.keys(m).length })}</span> : <StatusPill status={s.status} label={dict.enums.sessionStatus[s.status]} />}</span>
                <span className="flex items-center gap-1 text-xs font-medium text-accent">
                  <Icon name="check" size={14} />
                  <span className="max-md:hidden">{taken ? T.edit : T.take}</span>
                </span>
              </button>
            </li>
          );
        })}
        {list.length === 0 && <li className="border border-dashed border-fg/15 p-10 text-center text-mute">{T.none}</li>}
      </ul>

      {/* Attendance taker */}
      <Drawer
        open={!!session}
        onClose={() => setSelected(null)}
        title={session ? `${team(session.teamId).ageGroup} — ${TYPE[session.type]}` : ""}
        subtitle={session ? `${fmt(session.date, { weekday: "long", day: "numeric", month: "long" }, locale)} · ${fmtTime(session.start, locale)} · ${session.location}` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              {dict.dash.cancel}
            </Button>
            <Button onClick={save} disabled={pending} icon="check">
              {pending ? dict.dash.saving : T.saveRegister}
            </Button>
          </>
        }
      >
        <div className="mb-5 grid grid-cols-4 gap-px border border-fg/10 bg-fg/10 text-center">
          {counts.map((c) => (
            <div key={c.key} className="bg-paper-950 py-3">
              <p className="font-display text-3xl">{c.n}</p>
              <p className="text-xs font-medium text-mute">{dict.enums.attendance[c.key]}</p>
            </div>
          ))}
        </div>
        <div className="mb-3 flex justify-between">
          <p className="eyebrow">{tf(T.playersN, { n: players.length })}</p>
          <button type="button" className="text-xs font-medium text-accent hover:text-fg" onClick={() => setDraft(Object.fromEntries(players.map((p) => [p.id, "present" as const])))}>
            {T.markAll}
          </button>
        </div>
        <ul className="flex flex-col divide-y divide-fg/[0.06] border-y border-fg/[0.06]">
          {players.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center bg-maroon font-display text-snow">{p.number}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm">{p.name}</span>
                  <span className="text-xs font-medium text-mute">{dict.enums.position[p.position as "Forward"] ?? p.position}</span>
                </span>
              </span>
              <span className="flex shrink-0 gap-1" role="radiogroup" aria-label={tf(T.forPlayer, { name: p.name })}>
                {STATES.map((st) => {
                  const on = draft[p.id] === st.key;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={dict.enums.attendance[st.key]}
                      title={dict.enums.attendance[st.key]}
                      onClick={() => setDraft((d) => ({ ...d, [p.id]: st.key }))}
                      className={cn("grid h-9 w-9 place-items-center border font-mono text-xs transition-colors", on ? st.cls : "border-fg/15 text-mute hover:border-fg/40")}
                    >
                      {T.short[st.key]}
                    </button>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-mute">{T.saveNote}</p>
      </Drawer>

      {/* Create session */}
      <Drawer
        open={creating}
        onClose={() => setCreating(false)}
        title={T.createTitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              {dict.dash.cancel}
            </Button>
            <Button onClick={create} disabled={pending} icon="check">
              {pending ? dict.dash.saving : T.createBtn}
            </Button>
          </>
        }
      >
        <EntityForm
          id="session-form"
          values={form}
          onChange={setForm}
          errors={errors}
          fields={[
            { name: "teamId", label: dict.admin.f.team, type: "select", required: true, options: teams.filter((tm) => canCreateFor.includes(tm.id)).map((tm) => ({ value: tm.id, label: tm.ageGroup })) },
            { name: "type", label: T.type, type: "select", required: true, options: (["Technical", "Tactical", "Fitness", "Finishing", "Goalkeeping", "Match Prep", "Recovery"] as const).map((x) => ({ value: x, label: TYPE[x] })) },
            { name: "date", label: dict.admin.f.date, type: "date", required: true },
            { name: "location", label: dict.admin.f.location, type: "text", required: true },
            { name: "start", label: T.start, type: "time", required: true },
            { name: "end", label: T.end, type: "time", required: true },
            { name: "focus", label: T.focus, type: "text", span: 2, hint: T.focusHint },
          ]}
        />
      </Drawer>
    </>
  );
}
