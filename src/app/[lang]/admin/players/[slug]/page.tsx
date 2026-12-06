import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/i18n/Link";
import { getStaffSession, scope, staffPlayerDetail } from "@/services/admin";
import { isOwner } from "@/services/auth";
import { AvatarButton } from "@/components/portal/AvatarEditor";
import { getCoaches } from "@/services/public";
import { PageHeader, Card } from "@/components/dashboard/ui";
import { PlayerProfileCard } from "@/components/player/PlayerProfileCard";
import { AttendanceCalendar, AttendanceLegend } from "@/components/player/AttendanceCalendar";
import { LineChart } from "@/components/charts/LineChart";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { LinkButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getDict, getI18n } from "@/i18n/server";
import { attendanceSummary, categorySeries } from "@/lib/stats";
import { fmtDate } from "@/lib/time";
import { formatPhone, intlPhone } from "@/lib/phone";
import { playerQrUrl, qrSvg } from "@/server/qr";
import { PlayerQr } from "@/components/player/PlayerQr";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.f.player };
}

export default async function AdminPlayerPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ locale, t }, session, { slug }] = await Promise.all([getI18n(), getStaffSession(), params]);
  const A = t.admin.player;
  const { players, teams } = await scope(session);
  // scoped lookup: a coach requesting a player outside their teams gets a 404
  const scoped = players.find((x) => x.slug === slug);
  if (!scoped) notFound();
  const p = scoped;
  const [detail, coaches, qrUrl] = await Promise.all([staffPlayerDetail(p), getCoaches(), playerQrUrl(p.id)]);

  const team = teams.find((tm) => tm.id === p.teamId)!;
  const coach = coaches.find((c) => c.id === p.coachIds[0])!;
  const assessments = detail.assessments;
  const att = detail.attendance;
  const parents = detail.parents;
  const series = categorySeries(assessments).map((s) => ({ id: s.category, label: t.enums.skillCategory[s.category], color: CATEGORY_COLOR[s.category], points: s.points.map((pt) => ({ ...pt, label: assessments.find((a) => a.date === pt.date)?.period.split(" ")[0] ?? pt.label })) }));
  const lastMonth = att[0]?.date.slice(0, 7) ?? "";
  const sep = att.filter((a) => a.date.startsWith(lastMonth));

  return (
    <div className="mx-auto max-w-[1500px]">
      <Link href="/admin/players" className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-mute hover:text-fg">
        <Icon name="arrowLeft" size={13} /> {A.back}
      </Link>
      <PageHeader
        eyebrow={`${team.name} · #${p.number}`}
        title={`${p.firstName} ${p.lastName}`}
        actions={
          <>
            {isOwner(session) && p.userId && <AvatarButton userId={p.userId} name={`${p.firstName} ${p.lastName}`} avatar={p.avatar} className="h-9 w-9 border border-fg/15" />}
            <LinkButton href={`/admin/assessments?player=${p.slug}`} size="sm" icon={null} iconLeft="plus">
              {A.newAssessment}
            </LinkButton>
            <LinkButton href="/admin/training" variant="outline" size="sm" icon={null} iconLeft="check">
              {A.attendance}
            </LinkButton>
          </>
        }
      />
      <div data-dash>
        <PlayerProfileCard player={p} team={team} coach={coach} latest={assessments.at(-1)} previous={assessments.at(-2)} goals={detail.goals.filter((g) => g.status === "active")} milestones={detail.milestones} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Card title={A.trend} icon="trend" className="xl:col-span-8">
          {series[0]?.points.length ? (
            <div dir="ltr">
              <LineChart series={series} min={30} max={100} yTicks={[40, 60, 80, 100]} height={260} />
            </div>
          ) : (
            <p className="text-mute">{A.noAssessments}</p>
          )}
        </Card>
        <Card title={tf(A.septAttendance, { rate: attendanceSummary(sep).rate })} icon="check" className="xl:col-span-4">
          <AttendanceCalendar month={lastMonth} records={sep} compact />
          <AttendanceLegend className="mt-4" />
        </Card>
        <Card title={A.parents} icon="users" className="xl:col-span-4">
          <ul className="flex flex-col gap-3 text-sm">
            {parents.map((pa) => (
              <li key={pa.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {pa.name} <span className="text-mute">· {t.enums.relationship[pa.relationship]}</span>
                </span>
                <a href={`tel:${intlPhone(pa.phone)}`} className="font-mono text-xs text-fg-dim hover:text-accent" dir="ltr">
                  {formatPhone(pa.phone)}
                </a>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={A.private} icon="lock" className="xl:col-span-4">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-mute">{A.dob}</dt>
              <dd>{fmtDate(p.dob, locale)}</dd>
            </div>
            <div>
              <dt className="text-mute">{A.joined}</dt>
              <dd>{fmtDate(p.joinedAt, locale)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-mute">{A.medical}</dt>
              <dd>{p.medicalNotes ?? A.none}</dd>
            </div>
          </dl>
        </Card>
        <Card title={t.dash.qr.title} icon="qr" className="xl:col-span-4">
          <PlayerQr svg={qrSvg(qrUrl)} name={`${p.firstName} ${p.lastName}`} meta={`${team.name} · #${p.number}`} fileName={p.slug} />
        </Card>
      </div>
    </div>
  );
}
