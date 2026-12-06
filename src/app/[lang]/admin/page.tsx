import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { getStaffSession, overview } from "@/services/admin";
import { Card, PageHeader, Stat } from "@/components/dashboard/ui";
import { StatusPill } from "@/components/dashboard/DataTable";
import { Ring } from "@/components/charts/Ring";
import { LinkButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getDict, getI18n } from "@/i18n/server";
import { fmt, fmtLong, fmtTime, greeting, relativeDay, timeOfIso, today } from "@/lib/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.overview };
}

export default async function AdminOverview() {
  const [{ locale, t }, session] = await Promise.all([getI18n(), getStaffSession()]);
  const o = await overview(session);
  const O = t.admin.overview;
  const isAdmin = session.user.role === "admin";
  const team = (id: string) => o.teams.find((tm) => tm.id === id)!;
  const myTeams = o.teams.filter((tm) => session.coach && (tm.headCoachId === session.coach.id || tm.assistantCoachIds.includes(session.coach.id))).map((tm) => tm.ageGroup);
  const sep = locale === "ar" ? "، " : ", ";

  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader
        eyebrow={fmtLong(today(), locale)}
        title={`${greeting(locale)}${sep}${session.user.name.split(" ")[0]}`}
        description={isAdmin ? O.descAdmin : tf(O.descCoach, { list: myTeams.join(sep) || "—" })}
        actions={
          <>
            <LinkButton href="/admin/training" variant="outline" size="sm" icon={null} iconLeft="check">
              {O.takeAttendance}
            </LinkButton>
            <LinkButton href="/admin/assessments" size="sm" icon={null} iconLeft="plus">
              {O.newAssessment}
            </LinkButton>
          </>
        }
      />

      <div data-dash className="grid grid-cols-2 gap-px border border-fg/10 bg-fg/10 md:grid-cols-3 xl:grid-cols-5">
        {[
          { label: O.kpi.players, value: o.counts.players, href: "/admin/players", icon: "user" as const },
          { label: O.kpi.teams, value: o.counts.teams, href: isAdmin ? "/admin/teams" : "/admin/players", icon: "shield" as const },
          { label: O.kpi.coaches, value: o.counts.coaches, href: session.user.adminLevel === "owner" ? "/admin/coaches" : isAdmin ? "/coaches" : "/admin", icon: "whistle" as const },
          { label: O.kpi.parents, value: o.counts.parents, href: isAdmin ? "/admin/parents" : "/admin", icon: "users" as const },
          { label: O.kpi.apps, value: o.counts.applications, href: isAdmin ? "/admin/leads" : "/admin", icon: "flag" as const },
        ].map((k) => (
          <Link key={k.label} href={k.href} className="group bg-paper-850 p-5 transition-colors hover:bg-paper-950">
            <p className="flex items-center justify-between text-xs font-medium text-mute">
              {k.label}
              <Icon name={k.icon} size={15} className="text-accent opacity-60 transition-opacity group-hover:opacity-100" />
            </p>
            <p className="mt-3 font-display text-5xl">{k.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Card title={O.attendance6} icon="chart" className="xl:col-span-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <div className="flex shrink-0 items-center gap-4">
              <Ring value={o.attendanceRate} size={120} color="var(--color-present)" sub={O.september} />
            </div>
            <ul className="flex h-44 flex-1 items-end gap-2 sm:gap-4" aria-label={O.monthlyAria}>
              {o.attendanceTrend.map((m) => (
                <li key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="font-mono text-xs tabular">{m.value}%</span>
                  <span className="w-full max-w-14 bg-gradient-to-t from-maroon to-accent-bright" style={{ height: `${m.value}%` }} />
                  <span className="font-mono text-xs uppercase text-mute">{m.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title={O.attention} icon="bell" className="xl:col-span-4">
          <ul className="flex flex-col gap-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-late" /> {O.noSeptember}
              </span>
              <span className="font-mono">{o.pendingAssessments}</span>
            </li>
            {isAdmin && (
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-accent" /> {O.appsReview}
                </span>
                <span className="font-mono">{o.counts.applications}</span>
              </li>
            )}
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#2f6fb3]" /> {O.fixtures}
              </span>
              <span className="font-mono">{o.nextMatches.length}</span>
            </li>
          </ul>
          <div className="mt-6 grid gap-2">
            <Stat label={O.season} value="2026/27" sub={tf(O.delivered, { n: o.delivered })} />
          </div>
        </Card>

        <Card title={O.upcomingSessions} icon="calendar" className="xl:col-span-7" href="/admin/training" viewLabel={t.dash.view} bodyClassName="p-0">
          <ul className="divide-y divide-fg/[0.06]">
            {o.upcoming.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/training?session=${s.id}`} className="grid grid-cols-[64px_1fr_auto] items-center gap-4 px-5 py-3 transition-colors hover:bg-fg/[0.02]">
                  <span className="grid h-10 place-items-center font-display text-xl" style={{ background: team(s.teamId).color + "1f", color: team(s.teamId).color }}>
                    {team(s.teamId).ageGroup}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm">
                      {t.enums.sessionType[s.type]} · <span className="text-fg-dim">{s.focus}</span>
                    </span>
                    <span className="block text-xs font-medium text-mute">
                      {relativeDay(s.date, locale)} · {fmtTime(s.start, locale)} · {s.location}
                    </span>
                  </span>
                  <StatusPill status={s.status} label={t.enums.sessionStatus[s.status]} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={O.nextFixtures} icon="ball" className="xl:col-span-5" href={isAdmin ? "/admin/matches" : undefined} viewLabel={t.dash.view} bodyClassName="p-0">
          <ul className="divide-y divide-fg/[0.06]">
            {o.nextMatches.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <span>
                  <span className="block text-sm">
                    {team(m.teamId).ageGroup} {t.common.vs} {m.opponent}
                  </span>
                  <span className="block text-xs font-medium text-mute">
                    {fmt(m.date, { weekday: "short", day: "numeric", month: "short" }, locale)} · {timeOfIso(m.date, locale)} · {m.home ? t.common.homeMatch : t.common.away}
                  </span>
                </span>
                <span className="text-end text-xs text-mute">{m.competition}</span>
              </li>
            ))}
          </ul>
        </Card>

      </div>
    </div>
  );
}
