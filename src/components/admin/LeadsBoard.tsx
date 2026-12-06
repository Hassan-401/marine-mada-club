"use client";

import { useState, useTransition } from "react";
import { useOrigin } from "@/lib/useOrigin";
import { deleteLead, setLeadStatus } from "@/app/actions/admin";
import { DataTable, StatusPill } from "@/components/dashboard/DataTable";
import { useToast } from "@/components/dashboard/Toast";
import { Icon } from "@/components/ui/Icon";
import { formatPhone, intlPhone } from "@/lib/phone";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";

type Lead = { id: string; name: string; birthYear?: number; phone: string; note?: string; status: "new" | "contacted" | "approved" | "registered" | "closed"; playerId?: string; createdAt: string };
const STATUSES = ["new", "contacted", "approved", "registered", "closed"] as const;
/** what the office can set by hand — "registered" happens when the player creates the account */
const SETTABLE = ["new", "contacted", "approved", "closed"] as const;

/** Quick-form submissions: call / WhatsApp the family, then track where they are. */
export function LeadsBoard({ rows: initial }: { rows: Lead[] }) {
  const t = useDict();
  const L = t.admin.leads;
  const locale = useLocale();
  const toast = useToast();
  const [rows, setRows] = useState(initial);
  const [pending, start] = useTransition();
  const origin = useOrigin();

  const setStatus = (r: Lead, status: Lead["status"]) =>
    start(async () => {
      const res = await setLeadStatus(r.id, status);
      if (!res.ok) return toast({ tone: "error", title: t.dash.errors.couldNotUpdate });
      setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, status } : x)));
    });
  const remove = (r: Lead) =>
    confirm(L.confirmDelete) &&
    start(async () => {
      const res = await deleteLead(r.id);
      if (!res.ok) return toast({ tone: "error", title: t.dash.errors.couldNotUpdate });
      setRows((rs) => rs.filter((x) => x.id !== r.id));
    });

  // WhatsApp message with the sign-up link, to send once the booking is confirmed
  const signupWhatsApp = (r: Lead) => {
    const url = `${origin}${locale === "en" ? "/en" : ""}/signup`;
    const text = tf(L.waText, { name: r.name, phone: r.phone, url });
    return `https://wa.me/${intlPhone(r.phone).replace("+", "")}?text=${encodeURIComponent(text)}`;
  };

  return (
    <>
      <div data-dash className="mb-4 grid grid-cols-2 gap-px border border-fg/10 bg-fg/10 sm:grid-cols-5">
        {STATUSES.map((s) => (
          <div key={s} className="bg-paper-900 p-4">
            <StatusPill status={s === "registered" || s === "approved" ? "accepted" : s === "closed" ? "inactive" : s} label={L.status[s]} />
            <p className="mt-2 font-display text-4xl">{rows.filter((r) => r.status === s).length}</p>
          </div>
        ))}
      </div>
      <DataTable
        rows={rows}
        search={(r) => `${r.name} ${r.phone} ${r.birthYear ?? ""} ${r.note ?? ""}`}
        filters={[{ key: "status", label: L.statusLabel, options: STATUSES.map((s) => ({ value: s, label: L.status[s] })), test: (r, v) => r.status === v }]}
        columns={[
          {
            key: "name",
            header: L.name,
            primary: true,
            sort: (r) => r.createdAt,
            cell: (r) => (
              <span>
                <span className="block">{r.name}</span>
                <span className="block text-xs text-mute">
                  {r.birthYear ? `${L.born} ${r.birthYear}` : "—"} · {timeAgo(r.createdAt, locale)}
                </span>
                {r.note && <span className="mt-1 block max-w-[40ch] text-xs text-fg-dim">{r.note}</span>}
              </span>
            ),
          },
          {
            key: "phone",
            header: L.phone,
            cell: (r) => (
              <span className="flex flex-wrap items-center gap-2">
                <a href={`tel:${intlPhone(r.phone)}`} className="font-mono text-xs hover:text-accent" dir="ltr">
                  {formatPhone(r.phone)}
                </a>
                <a href={`https://wa.me/${intlPhone(r.phone).replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="grid h-8 w-8 place-items-center rounded-full bg-present/10 text-present hover:bg-present/20" aria-label={L.whatsapp}>
                  <Icon name="message" size={14} />
                </a>
              </span>
            ),
          },
          {
            key: "status",
            header: L.statusLabel,
            cell: (r) => (
              r.status === "registered" ? (
                <StatusPill status="accepted" label={L.status.registered} />
              ) : (
              <span className="flex flex-wrap items-center gap-1">
                {SETTABLE.map((s) => (
                  <button key={s} type="button" disabled={pending} onClick={() => setStatus(r, s)} className={cn("border px-2 py-1 text-xs", r.status === s ? "border-accent bg-accent text-paper-950" : "border-fg/15 text-fg-dim hover:border-fg/40")}>
                    {L.status[s]}
                  </button>
                ))}
                {r.status === "approved" && (
                  <a href={signupWhatsApp(r)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 bg-present/10 px-2 py-1 text-xs font-medium text-present hover:bg-present/20">
                    <Icon name="message" size={12} /> {L.sendLink}
                  </a>
                )}
              </span>
              )
            ),
          },
          {
            key: "del",
            header: "",
            cell: (r) => (
              <button type="button" onClick={() => remove(r)} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={L.delete}>
                <Icon name="trash" size={14} />
              </button>
            ),
          },
        ]}
      />
    </>
  );
}
