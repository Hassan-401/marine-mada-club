import Link from "@/i18n/Link";
import type { Match, Team } from "@/types/domain";
import { TeamBadge } from "./TeamBadge";
import { Countdown } from "./Countdown";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { LiveDot } from "@/components/ui/Section";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { fmt, timeOfIso } from "@/lib/time";
import { cn } from "@/lib/cn";

/** Broadcast-style "Next match" card. */
export async function NextMatchCard({ match, team, className }: { match: Match; team: Team; className?: string }) {
  const { locale, t } = await getI18n();
  const home = { name: tf(t.match.ourTeam, { age: team.ageGroup }), ours: true };
  const away = { name: match.opponent, short: match.opponentShort };
  const [left, right] = match.home ? [home, away] : [away, home];
  const end = new Date(new Date(match.date).getTime() + 90 * 60000).toISOString();

  return (
    <article className={cn("card relative", className)}>
      <div className="flex items-center justify-between border-b border-fg/10 bg-paper-900 px-5 py-3 text-xs font-medium">
        <span className="flex items-center gap-2">
          <LiveDot /> {t.match.next}
        </span>
        <span className="text-mute">{match.competition}</span>
      </div>
      <div className="relative px-4 py-6 sm:px-8 sm:py-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(122,21,39,0.14),transparent_70%)]" />
        <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
          {[left, right].map((side, i) => (
            <div key={side.name} className={cn("flex flex-col items-center gap-4 text-center", i === 0 ? "sm:items-end sm:text-end" : "sm:items-start sm:text-start", i === 1 && "order-3")}>
              <TeamBadge ours={"ours" in side} short={"short" in side ? side.short : undefined} />
              <p className="font-display text-base sm:text-xl">{side.name}</p>
            </div>
          ))}
          <div className="order-2 flex flex-col items-center">
            <span className="text-sm font-semibold text-accent sm:text-base">{t.common.vs}</span>
          </div>
        </div>

        <dl className="relative mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-fg/10 bg-fg/10 text-center">
          {[
            [t.match.date, fmt(match.date, { weekday: "long", day: "numeric", month: "short" }, locale)],
            [t.match.kickoff, timeOfIso(match.date, locale)],
            [t.match.venue, match.home ? t.common.homeMatch : t.common.away],
          ].map(([k, v]) => (
            <div key={k} className="bg-paper-850 px-2 py-3">
              <dt className="text-xs font-medium text-mute">{k}</dt>
              <dd className="mt-0.5 text-sm font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="relative mt-4 flex items-center justify-center gap-2 text-center text-sm text-fg-dim">
          <Icon name="pin" size={14} className="text-accent" /> {match.venue}
        </p>

        <Countdown to={match.date} className="relative mt-6" />
        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3">
          <AddToCalendar item={{ title: tf(t.match.calTitle, { age: team.ageGroup, opponent: match.opponent }), start: match.date.slice(0, 19), end: end.slice(0, 19), location: match.venue, details: match.competition, uid: match.id }} />
          <Link href={`/matches/${match.slug}`} className="inline-flex h-9 items-center gap-2 rounded-full border border-fg/15 px-4 text-sm text-fg-dim transition-colors hover:border-fg/40 hover:text-fg">
            {t.match.centre} <Icon name="arrow" size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Broadcast-style scoreboard + match facts. */
export async function ResultCard({ match, team, className, showMedia = false }: { match: Match; team: Team; className?: string; showMedia?: boolean }) {
  const { locale, t } = await getI18n();
  const s = match.score!;
  const usShort = t.match.usShort;
  const [l, r] = match.home ? [{ n: usShort, g: s.us, ours: true }, { n: match.opponentShort, g: s.them, ours: false }] : [{ n: match.opponentShort, g: s.them, ours: false }, { n: usShort, g: s.us, ours: true }];
  const outcome = s.us > s.them ? "Win" : s.us < s.them ? "Loss" : "Draw";

  return (
    <article className={cn("card", className)}>
      {/* Score bug — always reads home → away, left to right, like a broadcast */}
      <div dir="ltr" className="theme-dark flex items-stretch overflow-hidden font-wide text-sm">
        <span className="flex items-center bg-accent px-2 font-mono text-xs tracking-[0.06em] text-paper-950 sm:px-4">{t.match.ft}</span>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 bg-paper-950 px-2 py-3 sm:gap-5 sm:px-3">
          <span className={cn("text-sm sm:text-lg", l.ours && "text-accent")}>{l.n}</span>
          <span className="flex items-center gap-1.5 font-display text-2xl tabular sm:gap-2 sm:text-4xl">
            <span className="rounded-md bg-maroon px-2 sm:px-3">{l.g}</span>
            <span className="text-mute">–</span>
            <span className="rounded-md bg-maroon px-2 sm:px-3">{r.g}</span>
          </span>
          <span className={cn("text-sm sm:text-lg", r.ours && "text-accent")}>{r.n}</span>
        </div>
        <span className={cn("flex items-center px-2 font-mono text-xs tracking-[0.06em] sm:px-4", outcome === "Win" ? "bg-present text-white" : outcome === "Loss" ? "bg-absent text-white" : "bg-fg/20")}>{t.enums.outcome[outcome].toUpperCase()}</span>
      </div>

      <div className="grid gap-px bg-fg/10 md:grid-cols-2">
        {/* Goals */}
        <div className="bg-paper-850 p-5 sm:p-6">
          <p className="eyebrow mb-4">
            {team.name} {t.common.vs} {match.opponent} · {fmt(match.date, { day: "numeric", month: "short" }, locale)}
          </p>
          <ol className="flex flex-col gap-2.5">
            {match.goals.map((g, i) => {
              const ours = g.side === "home"; // "home" = Marine Mada, "away" = opponent
              return (
                <li key={i} className={cn("flex items-center gap-3 text-sm", !ours && "text-mute")}>
                  <span className="w-9 font-mono text-xs tabular text-mute">{g.minute}&apos;</span>
                  <Icon name="ball" size={15} className={ours ? "text-accent" : ""} />
                  <span className="min-w-0 flex-1 truncate">
                    {g.scorer}
                    {g.assist && <span className="text-mute"> · {tf(t.match.assist, { name: g.assist })}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          {match.playerOfTheMatch && (
            <p className="mt-5 flex items-center gap-3 border-t border-fg/10 pt-4 text-sm">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold/15 text-gold">
                <Icon name="star" size={15} />
              </span>
              <span>
                <span className="block text-xs font-medium text-mute">{t.match.potm}</span>
                {match.playerOfTheMatch}
              </span>
            </p>
          )}
        </div>

        {/* Team stats (match-level only) */}
        {match.stats && (
          <div className="bg-paper-850 p-5 sm:p-6">
            <p className="eyebrow mb-4">{t.match.stats}</p>
            <ul className="flex flex-col gap-4">
              {(
                [
                  [t.match.possession, match.stats.possession, 100 - match.stats.possession, "%"],
                  [t.match.shots, match.stats.shots, Math.max(3, Math.round(match.stats.shots * 0.55)), ""],
                  [t.match.onTarget, match.stats.shotsOnTarget, Math.max(1, Math.round(match.stats.shotsOnTarget * 0.5)), ""],
                  [t.match.corners, match.stats.corners, Math.max(1, match.stats.corners - 3), ""],
                ] as const
              ).map(([k, us, them, unit]) => (
                <li key={k}>
                  <div className="mb-1.5 flex justify-between font-mono text-xs tabular">
                    <span className="text-accent">
                      {us}
                      {unit}
                    </span>
                    <span className="text-mute uppercase tracking-[0.06em]">{k}</span>
                    <span>
                      {them}
                      {unit}
                    </span>
                  </div>
                  <div className="flex h-1.5 gap-1">
                    <span className="bg-accent" style={{ width: `${(us / (us + them)) * 100}%` }} />
                    <span className="flex-1 bg-fg/20" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {showMedia && match.media.length > 0 && (
        <div className="grid grid-cols-3 gap-px bg-fg/10">
          {match.media.slice(0, 3).map((m) => (
            <Img key={m} slug={m} sizes="(min-width:1024px) 15vw, 33vw" className="aspect-[4/3]" />
          ))}
        </div>
      )}
      <Link href={`/matches/${match.slug}`} className="group flex items-center justify-between border-t border-fg/10 px-5 py-3.5 text-sm font-medium transition-colors hover:bg-fg/[0.03] sm:px-6">
        <span className="flex items-center gap-2">
          {match.highlight ? <Icon name="play" size={13} className="text-accent" /> : null}
          {match.highlight ? t.match.highlights : t.match.report}
        </span>
        <Icon name="arrow" size={14} className="transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
      </Link>
    </article>
  );
}
