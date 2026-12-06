"use client";

import { useState, useTransition } from "react";
import { deleteMessage, setMessageStatus } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { useErr } from "@/components/dashboard/useErr";
import { Empty } from "@/components/dashboard/ui";
import { StatusPill } from "@/components/dashboard/DataTable";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { fmtDate, timeAgo } from "@/lib/time";
import { cn } from "@/lib/cn";
import { useDict, useLocale } from "@/i18n/client";

export type MessageRow = { id: string; name: string; email: string; phone?: string; topic: string; message: string; status: "new" | "handled"; createdAt: string };

/** Contact-form inbox: newest first, open messages highlighted. */
export function MessagesInbox({ rows: initial }: { rows: MessageRow[] }) {
  const t = useDict();
  const locale = useLocale();
  const errText = useErr();
  const I = t.admin.inbox;
  const toast = useToast();
  const [rows, setRows] = useState(initial);
  const [pending, start] = useTransition();

  const toggle = (r: MessageRow) =>
    start(async () => {
      const next = r.status === "new" ? "handled" : "new";
      const res = await setMessageStatus(r.id, next);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.errors.couldNotUpdate });
      setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
    });

  const remove = (r: MessageRow) =>
    confirm(I.confirmDelete) &&
    start(async () => {
      const res = await deleteMessage(r.id);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.couldNotDelete });
      setRows((rs) => rs.filter((x) => x.id !== r.id));
      toast({ tone: "success", title: I.deleted });
    });

  if (!rows.length) return <Empty icon="mail" title={I.empty} text={I.emptyText} />;

  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.id} data-dash className={cn("card p-4 sm:p-5", r.status === "handled" && "opacity-70")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{r.name}</p>
              <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute" dir="ltr">
                <a href={`mailto:${r.email}`} className="hover:text-fg">
                  {r.email}
                </a>
                {r.phone && (
                  <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="hover:text-fg">
                    {r.phone}
                  </a>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-fg/[0.06] px-2.5 py-1 text-xs">{I.topics[r.topic] ?? r.topic}</span>
              <StatusPill status={r.status === "new" ? "new" : "accepted"} label={r.status === "new" ? I.open : I.handled} />
            </div>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg-dim">{r.message}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-mute" title={fmtDate(r.createdAt.slice(0, 10), locale)}>
              {r.id} · {timeAgo(r.createdAt, locale)}
            </span>
            <span className="flex gap-2">
              <a href={`mailto:${r.email}?subject=${encodeURIComponent(r.id)}`} className="inline-flex h-9 items-center gap-2 rounded-full border border-fg/15 px-4 text-sm hover:border-fg/40">
                <Icon name="mail" size={14} /> {I.reply}
              </a>
              <Button size="sm" variant={r.status === "new" ? "primary" : "ghost"} disabled={pending} onClick={() => toggle(r)}>
                {r.status === "new" ? I.markHandled : I.reopen}
              </Button>
              <button type="button" disabled={pending} onClick={() => remove(r)} className="grid h-9 w-9 place-items-center rounded-full border border-fg/15 text-mute hover:border-absent/50 hover:text-absent disabled:opacity-40" aria-label={I.delete} title={I.delete}>
                <Icon name="trash" size={14} />
              </button>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
