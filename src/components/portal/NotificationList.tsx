"use client";

import Link from "@/i18n/Link";
import { useState } from "react";
import type { Notification } from "@/types/domain";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/cn";
import { useDict, useLocale } from "@/i18n/client";

const KIND: Record<Notification["kind"], IconName> = {
  training: "whistle",
  match: "ball",
  assessment: "trend",
  feedback: "message",
  announcement: "bell",
  media: "image",
};

/** PHASE 2: read state persists via a `notification_reads` table. */
export function NotificationList({ items, initiallyUnread }: { items: Notification[]; initiallyUnread: string[] }) {
  const t = useDict();
  const locale = useLocale();
  const N = t.portal.notifications;
  const [unread, setUnread] = useState(new Set(initiallyUnread));
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const shown = filter === "unread" ? items.filter((n) => unread.has(n.id)) : items;

  return (
    <div>
      <div data-dash className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex border border-fg/15 p-1" role="tablist">
          {(["all", "unread"] as const).map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cn("px-4 py-2 text-xs font-medium", filter === f ? "bg-fg text-paper-950" : "text-fg-dim")}>
              {f === "all" ? N.all : N.unread} {f === "unread" && unread.size > 0 && `(${unread.size})`}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" iconLeft="check" onClick={() => setUnread(new Set())} disabled={!unread.size}>
          {N.markAll}
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {shown.map((n) => {
          const icon = KIND[n.kind];
          const isUnread = unread.has(n.id);
          const body = (
            <>
              <span className={cn("grid h-11 w-11 shrink-0 place-items-center", isUnread ? "bg-accent/15 text-accent" : "bg-fg/[0.04] text-mute")}>
                <Icon name={icon} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={cn("text-sm", isUnread && "font-medium")}>{n.title}</span>
                  {isUnread && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label={t.portal.home.unread} />}
                </span>
                <span className="mt-1 block text-sm text-fg-dim">{n.body}</span>
                <span className="mt-2 block text-xs font-medium text-mute">
                  {t.enums.notificationKind[n.kind]} · {timeAgo(n.createdAt, locale)}
                  {n.audience.type === "all" ? ` · ${N.allFamilies}` : n.audience.type === "team" ? ` · ${N.team}` : ""}
                </span>
              </span>
              {n.href && <Icon name="chevronRight" size={16} className="shrink-0 self-center text-mute" />}
            </>
          );
          const cls = cn("flex gap-4 border p-4 transition-colors", isUnread ? "border-accent/30 bg-paper-850" : "border-fg/10 bg-paper-900", n.href && "hover:border-fg/30");
          const markRead = () =>
            setUnread((s) => {
              const c = new Set(s);
              c.delete(n.id);
              return c;
            });
          return (
            <li key={n.id} data-dash>
              {n.href ? (
                <Link href={n.href} className={cls} onClick={markRead}>
                  {body}
                </Link>
              ) : (
                <button type="button" className={cn(cls, "w-full text-start")} onClick={markRead}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
        {shown.length === 0 && <li className="border border-dashed border-fg/15 p-10 text-center text-mute">{N.caughtUp}</li>}
      </ul>
    </div>
  );
}
