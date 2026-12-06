"use client";

import { useMemo, useState, useTransition } from "react";
import type { Notification } from "@/types/domain";
import { sendNotification } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { Card } from "@/components/dashboard/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { useErr } from "@/components/dashboard/useErr";

type Opt = { id: string; label: string };
type Audience = "all" | "team" | "player";

export function NotificationComposer({ teams, players, playerTeam, familiesByTeam, totalFamilies, history }: { teams: Opt[]; players: Opt[]; playerTeam: Record<string, string>; familiesByTeam: Record<string, number>; totalFamilies: number; history: (Notification & { audienceLabel: string })[] }) {
  const t = useDict();
  const locale = useLocale();
  const errText = useErr();
  const N = t.admin.notify;
  const [kind, setKind] = useState<Notification["kind"]>("announcement");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [aud, setAud] = useState<Audience>("all");
  const [teamId, setTeamId] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(history);
  const [pending, start] = useTransition();
  const toast = useToast();

  const recipients = useMemo(() => (aud === "all" ? totalFamilies : aud === "team" ? (teamId ? familiesByTeam[teamId] ?? 0 : 0) : playerId ? 1 : 0), [aud, teamId, playerId, totalFamilies, familiesByTeam]);
  const audienceLabel = aud === "all" ? N.all : aud === "team" ? tf(N.teamLabel, { name: teams.find((tm) => tm.id === teamId)?.label ?? "" }) : players.find((p) => p.id === playerId)?.label ?? "";

  const send = () =>
    start(async () => {
      const audience = aud === "all" ? { type: "all" } : aud === "team" ? { type: "team", teamId } : { type: "player", playerId };
      const res = await sendNotification({ title, body, kind, audience });
      if (!res.ok) {
        setErrors(res.errors ?? {});
        return toast({ tone: "error", title: errText(res.error) ?? N.complete });
      }
      setSent((s) => [{ id: res.id, kind, title, body, createdAt: new Date().toISOString(), audience: audience as Notification["audience"], readBy: [], audienceLabel }, ...s]);
      toast({ tone: "success", title: N.sentToast, body: tf(N.sentBody, { n: res.recipients ?? recipients }) });
      setTitle("");
      setBody("");
      setErrors({});
    });

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <Card title={N.compose} icon="edit" className="xl:col-span-7">
        <div className="mb-5 flex flex-wrap gap-2">
          <span className="eyebrow me-2 self-center">{N.templates}</span>
          {N.tpl.map((tp) => (
            <button
              key={tp.title}
              type="button"
              onClick={() => {
                setTitle(tp.title);
                setBody(tp.body);
                setKind(tp.kind as Notification["kind"]);
              }}
              className="border border-fg/15 px-3 py-1.5 text-xs text-fg-dim hover:border-accent hover:text-fg"
            >
              {tp.title}
            </button>
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="n-title" label={N.title} required error={errText(errors.title)} className="sm:col-span-2">
            <Input id="n-title" value={title} onChange={(e) => setTitle(e.target.value)} invalid={!!errors.title} maxLength={90} />
          </Field>
          <Field id="n-body" label={N.message} required error={errText(errors.body)} hint={`${body.length}/500`} className="sm:col-span-2">
            <Textarea id="n-body" value={body} onChange={(e) => setBody(e.target.value)} invalid={!!errors.body} maxLength={500} />
          </Field>
          <Field id="n-kind" label={N.type}>
            <Select id="n-kind" value={kind} onChange={(e) => setKind(e.target.value as Notification["kind"])}>
              {(["announcement", "training", "match", "assessment", "feedback", "media"] as const).map((k) => (
                <option key={k} value={k}>
                  {t.enums.notificationKind[k]}
                </option>
              ))}
            </Select>
          </Field>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-xs font-medium text-fg-dim">{N.audience}</legend>
            <div className="grid grid-cols-3 gap-2" role="radiogroup">
              {(
                [
                  ["all", N.all, "users"],
                  ["team", N.team, "shield"],
                  ["player", N.player, "user"],
                ] as const
              ).map(([k, label, icon]) => (
                <button key={k} type="button" role="radio" aria-checked={aud === k} onClick={() => setAud(k)} className={cn("flex flex-col items-start gap-2 border p-3 text-start text-sm", aud === k ? "border-accent bg-accent/[0.06]" : "border-fg/15 hover:border-fg/30")}>
                  <Icon name={icon} size={16} className="text-accent" />
                  {label}
                </button>
              ))}
            </div>
            {aud === "team" && (
              <div className="mt-3">
                <Select aria-label={t.admin.f.team} value={teamId} onChange={(e) => setTeamId(e.target.value)} invalid={!!errors.audience}>
                  <option value="">{N.chooseTeam}</option>
                  {teams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.label}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {aud === "player" && (
              <div className="mt-3">
                <Select aria-label={t.admin.f.player} value={playerId} onChange={(e) => setPlayerId(e.target.value)} invalid={!!errors.audience}>
                  <option value="">{N.choosePlayer}</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} · {playerTeam[p.id]}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {errors.audience && <p className="mt-2 text-xs text-absent">{errText(errors.audience)}</p>}
          </fieldset>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-fg/10 pt-5">
          <p className="text-sm text-mute">
            {tf(N.reach, { n: recipients })}
          </p>
          <Button onClick={send} disabled={pending} icon="arrow">
            {pending ? t.common.sending : N.send}
          </Button>
        </div>
      </Card>

      <div className="flex flex-col gap-4 xl:col-span-5">
        <Card title={N.preview} icon="eye">
          <div className="mx-auto max-w-sm border border-fg/10 bg-paper-950 p-4">
            <div className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center bg-accent/15 text-accent">
                <Icon name="bell" size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{title || N.previewTitle}</p>
                <p className="mt-1 text-sm text-fg-dim">{body || N.previewBody}</p>
                <p className="mt-2 text-xs font-medium text-mute">
                  {t.enums.notificationKind[kind]} · {N.justNow} · {audienceLabel || "—"}
                </p>
              </div>
            </div>
          </div>
        </Card>
        <Card title={N.sent} icon="list" bodyClassName="p-0">
          <ul className="max-h-[420px] divide-y divide-fg/[0.06] overflow-y-auto">
            {sent.map((n) => (
              <li key={n.id} className="px-5 py-3">
                <p className="text-sm">{n.title}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-mute">{n.body}</p>
                <p className="mt-1 text-xs font-medium text-faint">
                  {n.audienceLabel} · {timeAgo(n.createdAt, locale)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
