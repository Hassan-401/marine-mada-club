"use client";

import { useMemo, useState, useTransition } from "react";
import { SKILLS, type SkillCategory } from "@/types/domain";
import { saveAssessment } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { Card } from "@/components/dashboard/ui";
import { RadarChart } from "@/components/charts/RadarChart";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { Field, Textarea, Checkbox } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { CATEGORIES, categoryScore, overall } from "@/lib/stats";
import { fmtDate } from "@/lib/time";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { useErr } from "@/components/dashboard/useErr";

type P = { id: string; slug: string; name: string; number: number; team: string; teamId: string; position: string; last?: { period: string; date: string; scores: Record<string, number> } };

const ALL = CATEGORIES.flatMap((c) => SKILLS[c].map((s) => ({ ...s, cat: c as SkillCategory })));

export function AssessmentStudio({ players, initial, period, recent }: { players: P[]; initial?: string; period: string; recent: { id: string; player: string; period: string; overall: number; coach: string; date: string }[] }) {
  const t = useDict();
  const locale = useLocale();
  const errText = useErr();
  const A = t.admin.assess;
  const skill = (k: string) => t.enums.skill[k as keyof typeof t.enums.skill];
  const [q, setQ] = useState("");
  const [pid, setPid] = useState(players.find((p) => p.slug === initial)?.id ?? players[0]?.id);
  const player = players.find((p) => p.id === pid)!;
  const base = (p: P) => Object.fromEntries(ALL.map((s) => [s.key, p.last?.scores[s.key] ?? 60]));
  const [scores, setScores] = useState<Record<string, number>>(() => base(player));
  const [summary, setSummary] = useState("");
  const [feedback, setFeedback] = useState("");
  const [publish, setPublish] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [log, setLog] = useState(recent);
  const [pending, start] = useTransition();
  const toast = useToast();

  const choose = (p: P) => {
    setPid(p.id);
    setScores(base(p));
    setSummary("");
    setFeedback("");
    setErrors({});
  };

  const shown = useMemo(() => players.filter((p) => `${p.name} ${p.team} ${p.number}`.toLowerCase().includes(q.toLowerCase())), [players, q]);
  const prev = player.last?.scores;
  const radarSkills = CATEGORIES.flatMap((c) => SKILLS[c].slice(0, 2));

  const save = () =>
    start(async () => {
      const res = await saveAssessment({ playerId: player.id, period, scores, summary, feedback, publish });
      if (!res.ok) {
        if (res.errors) setErrors(res.errors);
        return toast({ tone: "error", title: errText(res.error) ?? t.dash.fixFields });
      }
      setLog((l) => [{ id: res.id, player: player.name, period, overall: overall(scores), coach: t.dash.you, date: new Date().toISOString().slice(0, 10) }, ...l]);
      toast({ tone: "success", title: tf(publish ? A.savedPub : A.savedDraft, { name: player.name.split(" ")[0] }), body: publish ? A.pubBody : A.draftBody });
    });

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
      {/* Player picker */}
      <Card title={t.admin.f.player} icon="user" bodyClassName="p-0" className="xl:sticky xl:top-20 xl:max-h-[calc(100svh-6rem)]">
        <div className="border-b border-fg/10 p-3">
          <label className="relative block">
            <span className="sr-only">{A.search}</span>
            <Icon name="search" size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-mute" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.dash.searchPlaceholder} className="h-10 w-full border border-fg/10 bg-paper-950 ps-9 pe-3 text-sm focus:border-accent focus:outline-none" />
          </label>
        </div>
        <ul className="flex max-h-56 flex-col overflow-y-auto xl:max-h-none" role="listbox" aria-label={A.playersLabel}>
          {shown.map((p) => (
            <li key={p.id}>
              <button type="button" role="option" aria-selected={p.id === pid} onClick={() => choose(p)} className={cn("flex w-full items-center gap-3 border-s-2 px-4 py-2.5 text-start text-sm transition-colors", p.id === pid ? "border-accent bg-fg/[0.05]" : "border-transparent hover:bg-fg/[0.03]")}>
                <span className="grid h-8 w-8 shrink-0 place-items-center bg-maroon font-display text-snow">{p.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{p.name}</span>
                  <span className="text-xs font-medium text-mute">
                    {p.team} · {p.last ? tf(A.last, { period: p.last.period.split(" ")[0] }) : A.none}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
        <div data-dash className="flex flex-wrap items-end justify-between gap-4 border border-fg/10 bg-paper-900 p-5">
          <div>
            <p className="eyebrow">
              {period} · {player.team} · {t.enums.position[player.position as "Forward"] ?? player.position}
            </p>
            <p className="mt-1 font-display text-4xl rtl:text-3xl">{player.name}</p>
          </div>
          <div className="flex gap-6">
            {CATEGORIES.map((c) => {
              const v = categoryScore(scores, c);
              const d = prev ? v - categoryScore(prev, c) : 0;
              return (
                <div key={c} className="text-center">
                  <p className="text-xs font-medium" style={{ color: CATEGORY_COLOR[c] }}>
                    {t.enums.skillCategory[c]}
                  </p>
                  <p className="font-display text-3xl">{v}</p>
                  <p className={cn("font-mono text-xs", d > 0 ? "text-present" : d < 0 ? "text-absent" : "text-mute")}>{d > 0 ? `+${d}` : d}</p>
                </div>
              );
            })}
            <div className="border-s border-fg/10 ps-6 text-center">
              <p className="text-xs font-medium text-accent">{A.overall}</p>
              <p className="font-display text-3xl text-accent">{overall(scores)}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 2xl:grid-cols-[1fr_360px]">
          <Card title={A.scores} icon="list" bodyClassName="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {CATEGORIES.map((c) => (
              <fieldset key={c}>
                <legend className="mb-3 flex w-full items-center gap-2 border-b border-fg/10 pb-2 font-wide text-xs">
                  <span className="h-2 w-2" style={{ background: CATEGORY_COLOR[c] }} />
                  {t.enums.skillCategory[c]}
                </legend>
                <div className="flex flex-col gap-4">
                  {SKILLS[c].map((s) => {
                    const v = scores[s.key];
                    const p = prev?.[s.key];
                    return (
                      <div key={s.key}>
                        <label htmlFor={`sk-${s.key}`} className="mb-1.5 flex items-baseline justify-between text-sm">
                          <span className="text-fg-dim">{skill(s.key)}</span>
                          <span className="font-mono text-xs">
                            {p !== undefined && v !== p && <span className={cn("me-2", v > p ? "text-present" : "text-absent")}>{v > p ? `+${v - p}` : v - p}</span>}
                            <span className="text-fg">{v}</span>
                          </span>
                        </label>
                        <div className="relative">
                          <input
                            id={`sk-${s.key}`}
                            type="range"
                            min={0}
                            max={100}
                            value={v}
                            onChange={(e) => setScores((sc) => ({ ...sc, [s.key]: Number(e.target.value) }))}
                            className="h-2 w-full cursor-pointer appearance-none bg-fg/10 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-fg [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-fg"
                            style={{ background: `linear-gradient(${locale === "ar" ? "270deg" : "90deg"}, ${CATEGORY_COLOR[c]} ${v}%, rgba(34,11,16,0.1) ${v}%)` }}
                          />
                          {p !== undefined && <span aria-hidden className="pointer-events-none absolute top-1/2 h-3.5 w-px -translate-y-1/2 bg-fg/60" style={{ insetInlineStart: `${p}%` }} title={tf(A.lastMark, { n: p })} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </Card>

          <div className="flex flex-col gap-4">
            <Card title={A.shape} icon="target" action={<span className="font-mono text-xs uppercase text-mute">— — {player.last?.period.split(" ")[0] ?? "—"}</span>}>
              <RadarChart axes={radarSkills.map((s) => skill(s.key))} values={radarSkills.map((s) => scores[s.key])} previous={prev ? radarSkills.map((s) => prev[s.key]) : undefined} />
            </Card>
            <Card title={A.family} icon="message">
              <div className="flex flex-col gap-4">
                <Field id="summary" label={A.summary} required error={errText(errors.summary)} hint={A.summaryHint}>
                  <Textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} invalid={!!errors.summary} placeholder={tf(A.summaryPh, { name: player.name.split(" ")[0] })} />
                </Field>
                <Field id="feedback" label={A.feedback} hint={A.feedbackHint}>
                  <Textarea id="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                </Field>
                <Checkbox id="publish" checked={publish} onChange={setPublish}>
                  {A.publishNow}
                </Checkbox>
                <Button onClick={save} disabled={pending} icon="check" className="w-full">
                  {pending ? t.dash.saving : publish ? A.publish : A.draft}
                </Button>
              </div>
            </Card>
          </div>
        </div>

        <Card title={A.recent} icon="calendar" bodyClassName="p-0">
          <ul className="divide-y divide-fg/[0.06]">
            {log.slice(0, 8).map((r) => (
              <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-3 text-sm sm:grid-cols-[1fr_140px_80px_120px]">
                <span>{r.player}</span>
                <span className="text-mute max-sm:hidden">{r.period}</span>
                <span className="font-display text-2xl">{r.overall}</span>
                <span className="text-xs text-mute max-sm:hidden">
                  {r.coach} · {fmtDate(r.date, locale)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
