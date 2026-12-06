"use client";

import { useState, useTransition } from "react";
import { ResourceManager } from "@/components/dashboard/ResourceManager";
import { StatusPill } from "@/components/dashboard/DataTable";
import { Drawer } from "@/components/dashboard/Drawer";
import { useToast } from "@/components/dashboard/Toast";
import { saveMatchResult } from "@/app/actions/admin";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { fmt, timeOfIso } from "@/lib/time";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { useErr } from "@/components/dashboard/useErr";

export type MatchRow = {
  id: string;
  slug: string;
  teamId: string;
  team: string;
  opponent: string;
  competition: string;
  date: string;
  venue: string;
  home: string;
  status: string;
  score: string;
};
type Opt = { id: string; label: string };
type Goal = { minute: string; scorer: string; assist: string };

export function MatchesAdmin({ rows, teams, rosters }: { rows: MatchRow[]; teams: (Opt & { ageGroup: string })[]; rosters: Record<string, string[]> }) {
  const t = useDict();
  const locale = useLocale();
  const errText = useErr();
  const F = t.admin.f;
  const M = t.admin.matches;
  const [resultFor, setResultFor] = useState<MatchRow | null>(null);
  const [score, setScore] = useState({ us: "0", them: "0" });
  const [goals, setGoals] = useState<Goal[]>([]);
  const [potm, setPotm] = useState("");
  const [report, setReport] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const toast = useToast();

  const openResult = (m: MatchRow) => {
    setResultFor(m);
    const [us, them] = m.score ? m.score.split("–") : ["0", "0"];
    setScore({ us, them });
    setGoals([]);
    setPotm("");
    setReport("");
    setFiles([]);
    setError(null);
  };

  const setUs = (v: string) => {
    setScore((s) => ({ ...s, us: v }));
    const n = Math.max(0, Math.min(15, Number(v) || 0));
    setGoals((g) => Array.from({ length: n }, (_, i) => g[i] ?? { minute: "", scorer: "", assist: "" }));
  };

  const save = () =>
    start(async () => {
      if (!resultFor) return;
      const res = await saveMatchResult({
        matchId: resultFor.id,
        us: score.us,
        them: score.them,
        goals: goals.map((g) => ({ minute: g.minute, scorer: g.scorer, assist: g.assist || undefined })),
        playerOfTheMatch: potm || undefined,
        report,
      });
      if (!res.ok) {
        const msg = errText(res.error, res.count) ?? (res.errors ? t.dash.errors.checkGoals : t.dash.errors.couldNotSave);
        setError(msg);
        return toast({ tone: "error", title: msg });
      }
      setOverrides((o) => ({ ...o, [resultFor.id]: `${score.us}–${score.them}` }));
      toast({ tone: "success", title: M.published, body: `${resultFor.team} ${score.us}–${score.them} ${resultFor.opponent}${files.length ? tf(M.queued, { n: files.length }) : ""}` });
      setResultFor(null);
    });

  const roster = resultFor ? rosters[resultFor.teamId] ?? [] : [];

  return (
    <>
      <ResourceManager<MatchRow>
        entity="match"
        noun={t.admin.nouns.match}
        initial={rows}
        search={(r) => `${r.team} ${r.opponent} ${r.competition}`}
        filters={[
          { key: "team", label: F.team, options: teams.map((t) => ({ value: t.id, label: t.ageGroup })), test: (r, v) => r.teamId === v },
          { key: "status", label: F.status, options: (["upcoming", "finished"] as const).map((s) => ({ value: s, label: t.enums.matchStatus[s] })), test: (r, v) => r.status === v },
        ]}
        extraActions={(r) => (
          <button type="button" onClick={() => openResult(r)} className="flex h-8 items-center gap-1 border border-fg/15 px-2 text-xs font-medium text-accent hover:border-accent">
            <Icon name="ball" size={12} />
            {r.status === "finished" ? M.editResult : M.addResult}
          </button>
        )}
        columns={[
          {
            key: "fixture",
            header: F.fixture,
            primary: true,
            sort: (r) => r.date,
            cell: (r) => (
              <span>
                <span className="block">
                  {r.team} {t.common.vs} {r.opponent}
                </span>
                <span className="block text-xs text-mute">{r.competition}</span>
              </span>
            ),
          },
          { key: "date", header: F.date, sort: (r) => r.date, cell: (r) => <span className="font-mono text-xs">{fmt(r.date, { day: "numeric", month: "short" }, locale)} · {timeOfIso(r.date, locale)}</span> },
          { key: "venue", header: F.venue, cell: (r) => <span className="text-fg-dim">{r.home === "home" ? t.common.homeMatch : t.common.away}</span>, hideOnMobile: true },
          { key: "score", header: F.score, cell: (r) => <span className="font-display text-2xl" dir="ltr">{overrides[r.id] ?? (r.score || "—")}</span> },
          { key: "status", header: F.status, cell: (r) => { const st = overrides[r.id] ? "finished" : r.status; return <StatusPill status={st} label={t.enums.matchStatus[st as "finished"]} />; } },
        ]}
        fields={[
          { name: "teamId", label: F.ourTeam, type: "select", required: true, options: teams.map((t) => ({ value: t.id, label: t.label })) },
          { name: "home", label: F.homeAway, type: "select", required: true, options: [{ value: "home", label: t.common.homeMatch }, { value: "away", label: t.common.away }] },
          { name: "opponent", label: F.opponent, type: "text", required: true, span: 2 },
          { name: "competition", label: F.competition, type: "text", required: true },
          { name: "date", label: F.kickoff, type: "datetime-local", required: true },
          { name: "venue", label: F.location, type: "text", required: true, span: 2 },
        ]}
        toForm={(r) => ({ teamId: r?.teamId ?? "", home: r?.home ?? "home", opponent: r?.opponent ?? "", competition: r?.competition ?? "", date: r?.date.slice(0, 16) ?? "", venue: r?.venue ?? "Marine Mada Sports Complex · Field A" })}
        fromForm={(v, id, prev) => ({
          id,
          slug: prev?.slug ?? id,
          teamId: v.teamId as string,
          team: teams.find((t) => t.id === v.teamId)?.ageGroup ?? "",
          opponent: v.opponent as string,
          competition: v.competition as string,
          date: v.date as string,
          venue: v.venue as string,
          home: v.home as string,
          status: prev?.status ?? "upcoming",
          score: prev?.score ?? "",
        })}
      />

      <Drawer
        open={!!resultFor}
        onClose={() => setResultFor(null)}
        wide
        title={M.title}
        subtitle={resultFor ? `${resultFor.team} ${t.common.vs} ${resultFor.opponent} · ${fmt(resultFor.date, { day: "numeric", month: "long" }, locale)}` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setResultFor(null)}>
              {t.dash.cancel}
            </Button>
            <Button onClick={save} disabled={pending} icon="check">
              {pending ? M.publishing : M.publish}
            </Button>
          </>
        }
      >
        {resultFor && (
          <div className="flex flex-col gap-8">
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-4" dir="ltr">
              <Field id="us" label={tf(t.match.ourTeam, { age: resultFor.team })}>
                <Input id="us" type="number" min={0} max={15} value={score.us} onChange={(e) => setUs(e.target.value)} className="h-16 text-center font-display text-4xl" />
              </Field>
              <span className="pb-4 font-display text-3xl text-mute">–</span>
              <Field id="them" label={resultFor.opponent}>
                <Input id="them" type="number" min={0} max={15} value={score.them} onChange={(e) => setScore((s) => ({ ...s, them: e.target.value }))} className="h-16 text-center font-display text-4xl" />
              </Field>
            </div>

            <fieldset>
              <legend className="eyebrow mb-3">{M.goals}</legend>
              {goals.length === 0 && <p className="text-sm text-mute">{M.setScore}</p>}
              <ul className="flex flex-col gap-2">
                {goals.map((g, i) => (
                  <li key={i} className="grid grid-cols-[72px_1fr] gap-2 sm:grid-cols-[72px_1fr_1fr]">
                    <Input aria-label={tf(M.minute, { n: i + 1 })} placeholder={M.min} type="number" min={1} max={130} value={g.minute} onChange={(e) => setGoals((gs) => gs.map((x, j) => (j === i ? { ...x, minute: e.target.value } : x)))} />
                    <Select aria-label={tf(M.scorer, { n: i + 1 })} value={g.scorer} onChange={(e) => setGoals((gs) => gs.map((x, j) => (j === i ? { ...x, scorer: e.target.value } : x)))}>
                      <option value="">{M.scorerPh}</option>
                      {roster.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                      <option>{M.ownGoal}</option>
                    </Select>
                    <div className="col-span-2 sm:col-span-1">
                      <Select aria-label={tf(M.assist, { n: i + 1 })} value={g.assist} onChange={(e) => setGoals((gs) => gs.map((x, j) => (j === i ? { ...x, assist: e.target.value } : x)))}>
                        <option value="">{M.assistPh}</option>
                        {roster.filter((n) => n !== g.scorer).map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </Select>
                    </div>
                  </li>
                ))}
              </ul>
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="potm" label={M.potm}>
                <Select id="potm" value={potm} onChange={(e) => setPotm(e.target.value)}>
                  <option value="">{t.dash.select}</option>
                  {roster.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field id="media" label={M.media} hint={M.mediaHint}>
                <label className={cn("flex h-12 cursor-pointer items-center gap-2 border border-dashed border-fg/25 px-4 text-sm text-fg-dim hover:border-accent", files.length && "border-accent text-fg")}>
                  <Icon name="upload" size={16} />
                  {files.length ? tf(M.filesSelected, { n: files.length }) : M.chooseFiles}
                  <input id="media" type="file" multiple accept="image/*,video/*" className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
                </label>
              </Field>
            </div>
            <Field id="report" label={M.report}>
              <Textarea id="report" rows={5} value={report} onChange={(e) => setReport(e.target.value)} />
            </Field>
            {error && (
              <p role="alert" className="text-sm text-absent">
                {error}
              </p>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
