import type { Metadata } from "next";
import { SKILLS } from "@/types/domain";
import { getPlayerContext, childData } from "@/services/portal";
import { Card, Delta, Empty, PageHeader } from "@/components/dashboard/ui";
import { LineChart } from "@/components/charts/LineChart";
import { RadarChart } from "@/components/charts/RadarChart";
import { ProgressBar } from "@/components/charts/ProgressBar";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { Counter } from "@/components/animations/Counter";
import { tf } from "@/i18n/config";
import { getDict, getI18n } from "@/i18n/server";
import { CATEGORIES, categoryScore, categorySeries, compareLatest, overall } from "@/lib/stats";
import { fmtDate } from "@/lib/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.development };
}

export default async function DevelopmentPage() {
  const [{ locale, t }, { session, child }] = await Promise.all([getI18n(), getPlayerContext()]);
  const d = await childData(session, child.id);
  const D = t.portal.development;
  const cmp = compareLatest(d.assessments);
  if (!cmp) return <Empty icon="trend" title={D.noneTitle} text={D.noneText} />;

  const { current, previous } = cmp;
  const skill = (key: string) => t.enums.skill[key as keyof typeof t.enums.skill];
  const short = (label: string) => label.split(" ")[0];
  const series = categorySeries(d.assessments).map((s) => ({ id: s.category, label: t.enums.skillCategory[s.category], color: CATEGORY_COLOR[s.category], points: s.points.map((p) => ({ ...p, label: short(d.assessments.find((a) => a.date === p.date)?.period ?? p.label) })) }));
  const overallSeries = [{ id: "overall", label: D.overall, color: "#7a1527", points: d.assessments.map((a) => ({ label: short(a.period), value: overall(a.scores) })) }];
  const radarKeys = CATEGORIES.flatMap((c) => SKILLS[c]);
  const coachName = (id: string) => d.coaches.find((c) => c.id === id)?.name ?? D.coach;

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        eyebrow={`${child.firstName} ${child.lastName} · ${d.team.ageGroup}`}
        title={D.title}
        description={tf(D.desc, { period: current.period, coach: coachName(current.coachId), prev: previous?.period ?? D.baseline })}
      />

      {/* Pillar comparison */}
      <div data-dash className="grid grid-cols-2 gap-px border border-fg/10 bg-fg/10 lg:grid-cols-5">
        <div className="col-span-2 bg-paper-850 p-5 lg:col-span-1">
          <p className="text-xs font-medium text-mute">{D.overall}</p>
          <p className="mt-3 flex items-baseline gap-2 font-display" dir="ltr">
            <span className="text-2xl text-mute">{cmp.overallFrom}</span>
            <span className="text-mute">→</span>
            <Counter value={cmp.overallTo} className="text-6xl text-accent" />
          </p>
          <Delta value={cmp.overallTo - cmp.overallFrom} suffix={t.dash.pts} />
        </div>
        {cmp.categories.map((c) => (
          <div key={c.category} className="bg-paper-850 p-5">
            <p className="text-xs font-medium" style={{ color: CATEGORY_COLOR[c.category] }}>
              {t.enums.skillCategory[c.category]}
            </p>
            <p className="mt-3 flex items-baseline gap-2 font-display" dir="ltr">
              <span className="text-2xl text-mute">{c.from}</span>
              <span className="text-mute">→</span>
              <Counter value={c.to} className="text-5xl" />
            </p>
            <Delta value={c.to - c.from} suffix={t.dash.pts} />
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Card title={D.progress} icon="chart" className="xl:col-span-8">
          <div dir="ltr">
            <LineChart series={series} min={30} max={100} yTicks={[40, 50, 60, 70, 80, 90, 100]} height={300} />
          </div>
        </Card>
        <Card title={D.shape} icon="target" className="xl:col-span-4" action={<span className="text-xs font-medium text-mute">— — {previous ? short(previous.period) : ""}</span>}>
          <div className="mx-auto max-w-[360px]">
            <RadarChart axes={radarKeys.map((s) => skill(s.key))} values={radarKeys.map((s) => current.scores[s.key])} previous={previous ? radarKeys.map((s) => previous.scores[s.key]) : undefined} size={360} />
          </div>
        </Card>

        <Card title={D.summary} icon="message" className="xl:col-span-4">
          <p className="font-serif text-xl italic leading-snug rtl:text-lg rtl:leading-relaxed">&ldquo;{current.summary}&rdquo;</p>
          <p className="mt-4 text-sm text-mute">
            {coachName(current.coachId)} · {fmtDate(current.date, locale)}
          </p>
        </Card>

        <Card title={D.breakdown} icon="list" className="xl:col-span-8" bodyClassName="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {CATEGORIES.map((cat) => (
            <div key={cat}>
              <p className="mb-4 flex items-center justify-between border-b border-fg/10 pb-2 font-wide text-xs">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2" style={{ background: CATEGORY_COLOR[cat] }} />
                  {t.enums.skillCategory[cat]}
                </span>
                <span className="font-mono">{categoryScore(current.scores, cat)}</span>
              </p>
              <ul className="flex flex-col gap-4">
                {SKILLS[cat].map((s) => (
                  <li key={s.key}>
                    <ProgressBar label={skill(s.key)} value={current.scores[s.key]} delta={previous ? current.scores[s.key] - previous.scores[s.key] : undefined} color={CATEGORY_COLOR[cat]} suffix="" size="sm" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>

        <Card title={D.trend} icon="trend" className="xl:col-span-5">
          <div dir="ltr">
            <LineChart series={overallSeries} min={40} max={95} yTicks={[50, 60, 70, 80, 90]} height={220} />
          </div>
        </Card>

        <Card title={D.history} icon="calendar" className="xl:col-span-7" bodyClassName="p-0">
          <ul className="divide-y divide-fg/[0.06]">
            {[...d.assessments].reverse().map((a, i, arr) => {
              const prev = arr[i + 1];
              return (
                <li key={a.id}>
                  <details className="group" open={i === 0}>
                    <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 hover:bg-fg/[0.02] [&::-webkit-details-marker]:hidden">
                      <span className="w-32 font-wide text-sm">{a.period}</span>
                      <span className="font-display text-3xl">{overall(a.scores)}</span>
                      {prev && <Delta value={overall(a.scores) - overall(prev.scores)} />}
                      <span className="ms-auto text-xs text-mute max-sm:hidden">{coachName(a.coachId)}</span>
                    </summary>
                    <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-4">
                      {CATEGORIES.map((c) => (
                        <div key={c} className="border border-fg/10 p-3">
                          <p className="text-xs font-medium" style={{ color: CATEGORY_COLOR[c] }}>
                            {t.enums.skillCategory[c]}
                          </p>
                          <p className="font-display text-3xl">{categoryScore(a.scores, c)}</p>
                        </div>
                      ))}
                      <p className="col-span-2 text-sm text-fg-dim sm:col-span-4">{a.summary}</p>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
