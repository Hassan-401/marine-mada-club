import Link from "@/i18n/Link";
import { getPlayerContext, childData } from "@/services/portal";
import { Card, Delta, Stat } from "@/components/dashboard/ui";
import { PlayerAvatar } from "@/components/player/PlayerAvatar";
import { Ring } from "@/components/charts/Ring";
import { ProgressBar } from "@/components/charts/ProgressBar";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { Icon } from "@/components/ui/Icon";
import { PushToggle } from "@/components/portal/PushToggle";
import { env } from "@/server/db";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { compareLatest, improvementPct } from "@/lib/stats";
import { fmt, fmtLong, fmtTime, greeting, relativeDay, timeAgo, timeOfIso, today } from "@/lib/time";

export default async function PlayerDashboard() {
  const [{ locale, t }, { session, child }, cf] = await Promise.all([getI18n(), getPlayerContext(), env()]);
  const d = await childData(session, child.id);
  const h = t.portal.home;
  const cmp = compareLatest(d.assessments);
  const improvement = cmp ? improvementPct(cmp.overallFrom, cmp.overallTo) : 0;
  const coach = d.coaches[0];
  const view = t.dash.view;

  return (
    <div className="mx-auto max-w-[1400px]">
      <header data-dash className="mb-8 md:mb-10">
        <p className="eyebrow !text-accent">
          {fmtLong(today(), locale)} · {d.team.name}
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,5.5vw,5rem)] rtl:text-[clamp(2rem,4.2vw,3.6rem)]">
          {greeting(locale)}{locale === "ar" ? "، " : ", "}{h.parentBefore}
          <span className="text-accent">{child.firstName}</span>
          {h.parentAfter}
        </h1>
      </header>

      <PushToggle vapidKey={cf.VAPID_PUBLIC_KEY ?? null} className="mb-4" />

      <div className="grid gap-4 md:grid-cols-6 xl:grid-cols-12">
        {/* Player card */}
        <article data-dash className="relative overflow-hidden border border-fg/10 bg-paper-850 md:col-span-6 xl:col-span-5 xl:row-span-2">
          <div className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <PlayerAvatar first={child.firstName} last={child.lastName} number={child.number} className="h-full min-h-[260px]" />
            <div className="flex flex-col p-5 sm:p-6">
              <p className="text-xs font-medium text-mute">
                #{child.number} · {d.team.ageGroup}
              </p>
              <h2 className="mt-2 break-words font-display text-[clamp(2rem,3vw,3rem)] leading-[0.9] rtl:leading-[1.2]">
                {child.firstName}
                <br />
                {child.lastName}
              </h2>
              <p className="mt-3 text-sm text-fg-dim">
                {d.team.ageGroup} • {t.enums.position[child.position]}
              </p>
              <p className="text-sm text-mute">{child.role}</p>
              <div className="mt-auto grid grid-cols-2 gap-4 border-t border-fg/10 pt-4">
                <Stat label={h.overall} value={<span className="text-accent">{cmp?.overallTo ?? "—"}</span>} sub={cmp ? tf(h.thisMonth, { n: cmp.overallTo - cmp.overallFrom }) : undefined} tone="good" />
                <Stat label={h.milestones} value={d.milestones.length} sub={h.earned} />
              </div>
              <Link href="/portal/profile" className="mt-4 flex items-center gap-2 text-xs font-medium text-fg-dim hover:text-fg">
                {h.profileLink} <Icon name="arrow" size={12} />
              </Link>
            </div>
          </div>
        </article>

        {/* Next training */}
        <Card title={h.nextTraining} icon="calendar" className="md:col-span-3 xl:col-span-4" href="/portal/schedule" viewLabel={view}>
          {d.nextSession ? (
            <div className="flex h-full flex-col">
              <p className="font-display text-5xl rtl:text-4xl">{relativeDay(d.nextSession.date, locale)}</p>
              <p className="mt-1 text-fg-dim">
                {t.enums.sessionType[d.nextSession.type]} · {d.nextSession.focus}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium">
                <span className="flex items-center gap-1.5">
                  <Icon name="clock" size={13} className="text-accent" />
                  {fmtTime(d.nextSession.start, locale)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Icon name="pin" size={13} className="text-accent" />
                  {d.nextSession.location}
                </span>
              </div>
              <div className="mt-auto pt-5">
                <AddToCalendar
                  compact
                  item={{ title: `${child.firstName} — ${d.team.ageGroup} ${t.enums.sessionType[d.nextSession.type]}`, start: `${d.nextSession.date}T${d.nextSession.start}:00`, end: `${d.nextSession.date}T${d.nextSession.end}:00`, location: d.nextSession.location, uid: d.nextSession.id }}
                />
              </div>
            </div>
          ) : (
            <p className="text-mute">{h.noSessions}</p>
          )}
        </Card>

        {/* Attendance */}
        <Card title={h.attendance} icon="check" className="md:col-span-3 xl:col-span-3" href="/portal/attendance" viewLabel={view}>
          <div className="flex items-center gap-5">
            <Ring value={d.attendanceThisMonth.rate} size={104} color="var(--color-present)" sub={h.recent} />
            <ul className="flex flex-col gap-1.5 font-mono text-xs">
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 bg-present" /> {tf(h.present, { n: d.attendanceThisMonth.present })}
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 bg-absent" /> {tf(h.absent, { n: d.attendanceThisMonth.absent })}
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 bg-late" /> {tf(h.late, { n: d.attendanceThisMonth.late })}
              </li>
            </ul>
          </div>
          <p className="mt-4 text-xs text-mute">{tf(h.seasonRate, { rate: d.attendanceSeason.rate, n: d.attendanceSeason.total })}</p>
        </Card>

        {/* Latest assessment */}
        <Card title={h.latestAssessment} icon="trend" className="md:col-span-3 xl:col-span-4" href="/portal/development" viewLabel={view}>
          {cmp ? (
            <>
              <div className="flex items-end justify-between gap-3">
                <Stat label={cmp.current.period} value={<span className="text-present" dir="ltr">+{improvement}%</span>} sub={h.improvement} />
              </div>
              <ul className="mt-5 flex flex-col gap-3">
                {cmp.categories.map((c) => (
                  <li key={c.category} className="grid grid-cols-[76px_1fr_56px] items-center gap-3 text-sm">
                    <span className="text-fg-dim">{t.enums.skillCategory[c.category]}</span>
                    <ProgressBar value={c.to} color={CATEGORY_COLOR[c.category]} size="sm" showValue={false} />
                    <span className="text-end font-mono text-xs">
                      {c.to} <Delta value={c.to - c.from} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-mute">{h.firstSoon}</p>
          )}
        </Card>

        {/* Upcoming match */}
        <Card title={h.upcomingMatch} icon="ball" className="md:col-span-3 xl:col-span-3" href="/portal/matches" viewLabel={view}>
          {d.nextMatch ? (
            <div className="flex h-full flex-col">
              <p className="text-xs font-medium text-mute">{d.nextMatch.competition}</p>
              <p className="mt-2 font-display text-3xl leading-[0.95] rtl:text-2xl rtl:leading-snug">
                {t.common.vs} {d.nextMatch.opponent}
              </p>
              <p className="mt-3 font-display text-4xl text-accent rtl:text-3xl">{fmt(d.nextMatch.date, { weekday: "long" }, locale)}</p>
              <p className="text-xs font-medium">
                {timeOfIso(d.nextMatch.date, locale)} · {d.nextMatch.home ? t.common.homeMatch : t.common.away}
              </p>
            </div>
          ) : (
            <p className="text-mute">{h.noFixtures}</p>
          )}
        </Card>

        {/* Coach feedback */}
        <Card title={h.feedback} icon="message" className="md:col-span-6 xl:col-span-5" href="/portal/feedback" viewLabel={view}>
          {d.feedback[0] ? (
            <figure>
              <blockquote className="font-serif text-xl italic leading-snug sm:text-2xl rtl:text-lg rtl:leading-relaxed">&ldquo;{d.feedback[0].body}&rdquo;</blockquote>
              <figcaption className="mt-4 flex items-center gap-3 text-sm">
                <span className="grid h-8 w-8 place-items-center bg-maroon font-display text-snow">{coach?.name[0]}</span>
                <span>
                  {d.coaches.find((c) => c.id === d.feedback[0].coachId)?.name}
                  <span className="block text-xs text-mute">
                    {d.feedback[0].context} · {fmt(d.feedback[0].date, { day: "numeric", month: "short" }, locale)}
                  </span>
                </span>
              </figcaption>
            </figure>
          ) : (
            <p className="text-mute">{h.noFeedback}</p>
          )}
        </Card>

        {/* Goals */}
        <Card title={h.goals} icon="target" className="md:col-span-3 xl:col-span-4" href="/portal/goals" viewLabel={view}>
          <ul className="flex flex-col gap-4">
            {d.goals
              .filter((g) => g.status === "active")
              .slice(0, 4)
              .map((g) => (
                <li key={g.id}>
                  <ProgressBar label={g.title} value={g.progress} color={CATEGORY_COLOR[g.category]} size="sm" />
                </li>
              ))}
          </ul>
        </Card>

        {/* Notifications */}
        <Card title={h.updates} icon="bell" className="md:col-span-3 xl:col-span-3" href="/portal/notifications" viewLabel={view}>
          <ul className="flex flex-col divide-y divide-fg/[0.06]">
            {d.notifications.slice(0, 4).map((n) => (
              <li key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                <p className="flex items-start gap-2 text-sm">
                  {!n.readBy.includes(session.user.id) && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label={h.unread} />}
                  <span>{n.title}</span>
                </p>
                <p className="mt-0.5 text-xs font-medium text-mute">{timeAgo(n.createdAt, locale)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
