import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { PlayerProfileCard } from "@/components/player/PlayerProfileCard";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getDict, getI18n } from "@/i18n/server";
import { fmt, fmtDate } from "@/lib/time";
import { playerQrUrl, qrSvg } from "@/server/qr";
import { PlayerQr } from "@/components/player/PlayerQr";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.profile };
}

export default async function ProfilePage() {
  const [{ locale, t }, { session, child }] = await Promise.all([getI18n(), getPlayerContext()]);
  const [d, qrUrl] = await Promise.all([childData(session, child.id), playerQrUrl(child.id)]);
  const P = t.portal.profile;
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow={tf(t.common.program, { name: d.program.name })} title={P.title} />
      <div data-dash>
        <PlayerProfileCard player={child} team={d.team} coach={d.coaches[0]} latest={d.assessments.at(-1)} previous={d.assessments.at(-2)} goals={d.goals.filter((g) => g.status === "active")} milestones={d.milestones} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card title={P.journey} icon="flag" className="lg:col-span-7">
          <ol className="relative border-s border-fg/10 ps-6">
            {d.journey.map((j) => (
              <li key={j.date + j.title} className="relative pb-6 last:pb-0">
                <span className="absolute -start-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                <p className="text-xs font-medium text-mute">{fmt(j.date, { month: "long", year: "numeric" }, locale)}</p>
                <p className="mt-1 font-wide text-sm">{j.title}</p>
                <p className="mt-1 text-sm text-fg-dim">{j.detail}</p>
              </li>
            ))}
          </ol>
        </Card>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Card title={t.dash.qr.mine} icon="qr">
            <PlayerQr svg={qrSvg(qrUrl)} name={`${child.firstName} ${child.lastName}`} meta={`${d.team.name} · #${child.number}`} fileName={child.slug} />
          </Card>
          <Card title={P.staff} icon="users">
            <ul className="flex flex-col gap-3">
              {d.coaches.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>{c.name}</span>
                  <span className="text-end text-xs text-mute">{c.title}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title={P.private} icon="lock">
            <dl className="flex flex-col divide-y divide-fg/[0.06] text-sm">
              {[
                [P.dob, fmtDate(child.dob, locale)],
                [P.program, `${d.program.name} · ${d.program.ages}`],
                [P.memberSince, fmtDate(child.joinedAt, locale)],
                [P.medical, child.medicalNotes ?? P.none],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-2.5">
                  <dt className="text-mute">{k}</dt>
                  <dd className="text-end">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-start gap-2 text-xs text-mute">
              <Icon name="shield" size={13} className="mt-0.5 shrink-0 text-accent" />
              {P.note}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
