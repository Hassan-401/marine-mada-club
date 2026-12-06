import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { Ring } from "@/components/charts/Ring";
import { ProgressBar } from "@/components/charts/ProgressBar";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getDict, getI18n } from "@/i18n/server";
import { fmtDate } from "@/lib/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.goals };
}

export default async function GoalsPage() {
  const [{ locale, t }, { session, child }] = await Promise.all([getI18n(), getPlayerContext()]);
  const d = await childData(session, child.id);
  const G = t.portal.goals;
  const active = d.goals.filter((g) => g.status === "active");
  const achieved = d.goals.filter((g) => g.status === "achieved");
  const avg = active.length ? Math.round(active.reduce((a, g) => a + g.progress, 0) / active.length) : 0;
  const coachName = (id: string) => d.coaches.find((c) => c.id === id)?.name ?? t.portal.development.coach;

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader eyebrow={child.firstName} title={G.title} description={G.desc} />
      <div className="grid gap-4 lg:grid-cols-12">
        <Card title={G.overall} icon="target" className="lg:col-span-4">
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <Ring value={avg} size={170} sub={G.average} />
            <p className="text-sm text-mute">{tf(G.counts, { a: active.length, b: achieved.length })}</p>
          </div>
        </Card>
        <div className="flex flex-col gap-3 lg:col-span-8">
          {active.map((g) => (
            <article key={g.id} data-dash className="border border-fg/10 bg-paper-850 p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: CATEGORY_COLOR[g.category] }}>
                  {t.enums.skillCategory[g.category]}
                </span>
                <span className="text-xs font-medium text-mute">{tf(G.target, { date: fmtDate(g.target, locale) })}</span>
              </div>
              <ProgressBar label={g.title} value={g.progress} color={CATEGORY_COLOR[g.category]} size="lg" className="[&_span.text-sm]:font-display [&_span.text-sm]:text-3xl [&_span.text-sm]:text-fg rtl:[&_span.text-sm]:text-2xl" />
              <p className="mt-3 text-xs text-mute">{tf(G.setBy, { name: coachName(g.createdBy) })}</p>
            </article>
          ))}
        </div>
      </div>
      {achieved.length > 0 && (
        <Card title={G.achieved} icon="medal" className="mt-4">
          <ul className="grid gap-2 sm:grid-cols-2">
            {achieved.map((g) => (
              <li key={g.id} className="flex items-center gap-3 border border-gold/25 bg-gold/[0.06] p-4">
                <Icon name="check" size={18} className="text-gold" />
                <span className="flex-1">{g.title}</span>
                <span className="font-mono text-xs text-mute">{fmtDate(g.target, locale)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
