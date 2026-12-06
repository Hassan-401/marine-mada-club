"use client";

import { useState, useTransition } from "react";
import Link from "@/i18n/Link";
import type { RegistrationApplication } from "@/types/domain";
import { approveApplication, updateApplication } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { DataTable, StatusPill } from "@/components/dashboard/DataTable";
import { Drawer } from "@/components/dashboard/Drawer";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Form";
import { ageOn, fmtDate, timeAgo } from "@/lib/time";
import { formatPhone, intlPhone } from "@/lib/phone";
import { errorText } from "@/lib/validation";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { useErr } from "@/components/dashboard/useErr";

type Row = RegistrationApplication & { programName: string; playerSlug?: string };
type TeamOpt = { id: string; label: string; ageGroup: string; programId: string };
const STATUSES = ["new", "contacted", "accepted", "declined"] as const;

/** Player sign-ups: review, then approve (creates the account and assigns a team) or decline. */
export function ApplicationsBoard({ rows: initial, teams }: { rows: Row[]; teams: TeamOpt[] }) {
  const t = useDict();
  const locale = useLocale();
  const errText = useErr();
  const A = t.admin.apps;
  const S = t.enums.appStatus;
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState<Row | null>(null);
  const [team, setTeam] = useState("");
  const [number, setNumber] = useState("");
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const toast = useToast();

  const show = (r: Row | null) => {
    setOpen(r);
    setFieldErr({});
    setNumber("");
    // Suggest the team of the chosen program for the player's age group.
    const sameProgram = r ? teams.filter((x) => x.programId === r.programId) : [];
    setTeam(sameProgram.length === 1 ? sameProgram[0].id : "");
  };
  const patch = (id: string, p: Partial<Row>) => {
    setRows((rs) => rs.map((x) => (x.id === id ? { ...x, ...p } : x)));
    setOpen((o) => (o && o.id === id ? { ...o, ...p } : o));
  };

  const setStatus = (r: Row, status: Row["status"]) =>
    start(async () => {
      const res = await updateApplication(r.id, status);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.errors.couldNotUpdate });
      patch(r.id, { status });
      toast({ tone: "success", title: tf(A.marked, { status: S[status] }), body: `${r.child.firstName} ${r.child.lastName}` });
    });

  const approve = (r: Row) => {
    if (!team) return setFieldErr({ teamId: "team" });
    start(async () => {
      const res = await approveApplication(r.id, { teamId: team, number });
      if (!res.ok) {
        setFieldErr(res.errors ?? {});
        if (res.error) toast({ tone: "error", title: errText(res.error) ?? t.dash.errors.couldNotUpdate });
        return;
      }
      patch(r.id, { status: "accepted", playerId: res.id, playerSlug: res.slug });
      toast({ tone: "success", title: A.approved, body: tf(A.approvedBody, { name: r.child.firstName, phone: formatPhone(r.phone) }) });
    });
  };

  return (
    <>
      <div data-dash className="mb-4 grid grid-cols-2 gap-px border border-fg/10 bg-fg/10 sm:grid-cols-4">
        {STATUSES.map((s) => (
          <div key={s} className="bg-paper-900 p-4">
            <StatusPill status={s} label={S[s]} />
            <p className="mt-2 font-display text-4xl">{rows.filter((r) => r.status === s).length}</p>
          </div>
        ))}
      </div>
      <DataTable
        rows={rows}
        search={(r) => `${r.child.firstName} ${r.child.lastName} ${r.parent.name} ${r.phone} ${r.parent.phone}`}
        filters={[{ key: "status", label: A.status, options: STATUSES.map((s) => ({ value: s, label: S[s] })), test: (r, v) => r.status === v }]}
        onRowClick={show}
        columns={[
          {
            key: "child",
            header: A.player,
            primary: true,
            sort: (r) => r.createdAt,
            cell: (r) => (
              <span>
                <span className="block">
                  {r.child.firstName} {r.child.lastName}
                </span>
                <span className="block text-xs text-mute">
                  {tf(A.ageAny, { age: ageOn(r.child.dob), position: r.child.position ? (t.enums.position[r.child.position as "Forward"] ?? r.child.position) : A.anyPosition })}
                </span>
              </span>
            ),
          },
          { key: "program", header: A.program, cell: (r) => r.programName },
          { key: "phone", header: A.loginPhone, cell: (r) => <span className="font-mono text-xs" dir="ltr">{formatPhone(r.phone)}</span>, hideOnMobile: true },
          { key: "parent", header: A.parent, cell: (r) => r.parent.name, hideOnMobile: true },
          { key: "received", header: A.received, sort: (r) => r.createdAt, cell: (r) => <span className="font-mono text-xs text-mute">{timeAgo(r.createdAt, locale)}</span> },
          { key: "status", header: A.status, cell: (r) => <StatusPill status={r.status} label={S[r.status]} /> },
        ]}
      />
      <Drawer open={!!open} onClose={() => show(null)} title={open ? `${open.child.firstName} ${open.child.lastName}` : ""} subtitle={open ? `${A.registration} · ${open.programName}` : ""}>
        {open && (
          <div className="flex flex-col gap-8">
            {open.status === "accepted" ? (
              <div className="border border-present/30 bg-present/[0.06] p-4 text-sm">
                <p className="font-medium text-present">{A.acceptedNote}</p>
                <p className="mt-1 text-fg-dim">{tf(A.loginWith, { phone: formatPhone(open.phone) })}</p>
                {open.playerSlug && (
                  <Link href={`/admin/players/${open.playerSlug}`} className="mt-3 inline-block font-medium text-accent underline-offset-4 hover:underline">
                    {A.openPlayer}
                  </Link>
                )}
              </div>
            ) : (
              <>
                <div className="border border-fg/10 bg-paper-900 p-4">
                  <p className="eyebrow mb-1">{A.approveTitle}</p>
                  <p className="mb-4 text-sm text-fg-dim">{A.approveDesc}</p>
                  <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                    <Field id="app-team" label={A.team} required error={errorText(t.validation, fieldErr.teamId)}>
                      <Select id="app-team" value={team} onChange={(e) => setTeam(e.target.value)} invalid={!!fieldErr.teamId}>
                        <option value="">{t.wizard.select}</option>
                        {teams.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field id="app-number" label={A.number} hint={A.numberHint} error={errorText(t.validation, fieldErr.number) ?? (fieldErr.number ? A.numberTaken : undefined)}>
                      <Input id="app-number" type="number" min={1} max={99} dir="ltr" value={number} onChange={(e) => setNumber(e.target.value)} />
                    </Field>
                  </div>
                  <Button size="sm" iconLeft="check" className="mt-4" disabled={pending} onClick={() => approve(open)}>
                    {A.accept}
                  </Button>
                </div>
                <div>
                  <p className="eyebrow mb-3">{A.status}</p>
                  <div className="flex flex-wrap gap-2">
                    {(["new", "contacted", "declined"] as const).map((s) => (
                      <button key={s} type="button" disabled={pending} onClick={() => setStatus(open, s)} className={cn("border px-3 py-2 text-xs font-medium", open.status === s ? "border-accent bg-accent text-paper-950" : "border-fg/15 text-fg-dim hover:border-fg/40")}>
                        {S[s]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              {[
                [A.dob, tf(A.dobValue, { date: fmtDate(open.child.dob, locale), age: ageOn(open.child.dob) })],
                [A.position, open.child.position ? (t.enums.position[open.child.position as "Forward"] ?? open.child.position) : "—"],
                [A.experience, open.child.experience ?? open.child.club ?? "—"],
                [A.slot, open.preferredSlot ? (open.preferredSlot === "group-a" ? t.wizard.groupA : open.preferredSlot === "group-b" ? t.wizard.groupB : open.preferredSlot) : "—"],
                [A.loginPhone, formatPhone(open.phone)],
                [A.parent, `${open.parent.name} (${t.enums.relationship[open.parent.relationship as "Father"] ?? open.parent.relationship})`],
                [A.phone, formatPhone(open.parent.phone)],
                [A.email, open.parent.email || "—"],
                [A.received, fmtDate(open.createdAt.slice(0, 10), locale)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-medium text-mute">{k}</dt>
                  <dd className="mt-1 break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {open.child.medical && <p className="border-s-2 border-absent ps-4 text-sm text-fg-dim">{open.child.medical}</p>}
            {open.notes && <p className="border-s-2 border-accent ps-4 text-sm text-fg-dim">{open.notes}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" iconLeft="phone" onClick={() => location.assign(`tel:${intlPhone(open.parent.phone)}`)}>
                {A.call}
              </Button>
              <Button variant="outline" size="sm" iconLeft="message" onClick={() => window.open(`https://wa.me/${intlPhone(open.parent.phone).replace("+", "")}`, "_blank", "noopener")}>
                {A.whatsapp}
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
