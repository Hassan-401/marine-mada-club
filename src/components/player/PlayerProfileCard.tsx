import { SKILLS, type Assessment, type Coach, type DevelopmentGoal, type Milestone, type Player, type Team } from "@/types/domain";
import { PlayerAvatar } from "./PlayerAvatar";
import { RadarChart } from "@/components/charts/RadarChart";
import { ProgressBar } from "@/components/charts/ProgressBar";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Section";
import { CATEGORIES, categoryScore, overall } from "@/lib/stats";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { ageOn, fmtDate } from "@/lib/time";
import { cn } from "@/lib/cn";

const MILESTONE_ICON: Record<Milestone["kind"], Parameters<typeof Icon>[0]["name"]> = {
  sessions: "calendar",
  attendance: "check",
  "first-goal": "ball",
  "most-improved": "trend",
  tournament: "trophy",
  captain: "star",
  "clean-sheet": "shield",
  selection: "flag",
};

/** Full player profile card — Player Portal and Admin only (never on the public site). */
export async function PlayerProfileCard({
  player,
  team,
  coach,
  latest,
  previous,
  goals,
  milestones,
  className,
}: {
  player: Player;
  team: Team;
  coach: Coach;
  latest?: Assessment;
  previous?: Assessment;
  goals: DevelopmentGoal[];
  milestones: Milestone[];
  className?: string;
}) {
  const { locale, t } = await getI18n();
  const C = t.portal.card;
  const ov = latest ? overall(latest.scores) : null;
  const ovPrev = previous ? overall(previous.scores) : null;
  const axes = CATEGORIES.flatMap((c) => SKILLS[c].slice(0, 2).map((s) => t.enums.skill[s.key as keyof typeof t.enums.skill]));
  const keys = CATEGORIES.flatMap((c) => SKILLS[c].slice(0, 2).map((s) => s.key));

  return (
    <article className={cn("grid overflow-hidden border border-fg/10 bg-paper-850 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]", className)}>
      {/* Identity */}
      <div className="relative flex flex-col">
        <PlayerAvatar first={player.firstName} last={player.lastName} number={player.number} photo={player.avatar} className="aspect-[4/3] w-full lg:aspect-auto lg:flex-1" />
        <span aria-hidden className="pointer-events-none absolute end-4 top-2 font-display text-[9rem] leading-none text-fg/10 sm:text-[12rem]">
          {player.number}
        </span>
        <div className="border-t border-fg/10 p-6 sm:p-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">
                {team.name} · #{player.number}
              </p>
              <h3 className="mt-2 font-display text-5xl sm:text-6xl rtl:text-4xl rtl:leading-tight rtl:sm:text-5xl">
                {player.firstName}
                <br />
                {player.lastName}
              </h3>
            </div>
            {ov !== null && (
              <div className="text-end">
                <p className="eyebrow">{C.overall}</p>
                <p className="font-display text-6xl text-accent">{ov}</p>
                {ovPrev !== null && <p className="font-mono text-xs text-present">{tf(C.thisMonth, { n: ov - ovPrev })}</p>}
              </div>
            )}
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-fg/10 pt-6 text-sm sm:grid-cols-3">
            {[
              [C.age, `${ageOn(player.dob)}`],
              [C.position, t.enums.position[player.position]],
              [C.role, player.role],
              [C.team, team.ageGroup],
              [C.foot, t.enums.foot[player.foot]],
              [C.joined, fmtDate(player.joinedAt, locale)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-medium text-mute">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
            <div className="col-span-2 sm:col-span-3">
              <dt className="text-xs font-medium text-mute">{C.coach}</dt>
              <dd className="mt-1">
                {coach.name} <span className="text-mute">· {coach.title}</span>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Data */}
      <div className="grid border-t border-fg/10 lg:border-s lg:border-t-0">
        {latest && (
          <div className="grid gap-6 border-b border-fg/10 p-6 sm:grid-cols-[1fr_1.1fr] sm:p-8">
            <div>
              <div className="flex items-center justify-between">
                <p className="eyebrow">{C.latest}</p>
                <Tag>{latest.period}</Tag>
              </div>
              <ul className="mt-6 flex flex-col gap-4">
                {CATEGORIES.map((c) => (
                  <li key={c}>
                    <ProgressBar
                      label={t.enums.skillCategory[c]}
                      value={categoryScore(latest.scores, c)}
                      delta={previous ? categoryScore(latest.scores, c) - categoryScore(previous.scores, c) : undefined}
                      color={CATEGORY_COLOR[c]}
                      suffix=""
                    />
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-full max-w-[320px]">
              <RadarChart axes={axes} values={keys.map((k) => latest.scores[k])} previous={previous ? keys.map((k) => previous.scores[k]) : undefined} />
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2">
          <div className="border-b border-fg/10 p-6 sm:border-b-0 sm:border-e sm:p-8">
            <p className="eyebrow mb-5">{C.goals}</p>
            <ul className="flex flex-col gap-5">
              {goals.slice(0, 4).map((g) => (
                <li key={g.id}>
                  <ProgressBar label={g.title} value={g.progress} color={CATEGORY_COLOR[g.category]} size="sm" />
                </li>
              ))}
            </ul>
          </div>
          <div className="p-6 sm:p-8">
            <p className="eyebrow mb-5">{C.milestones}</p>
            <ul className="grid grid-cols-1 gap-2">
              {milestones.slice(0, 5).map((m) => (
                <li key={m.id} className="flex items-center gap-3 border border-fg/[0.08] bg-paper-950/60 px-3 py-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center bg-gold/10 text-gold">
                    <Icon name={MILESTONE_ICON[m.kind]} size={15} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{m.title}</span>
                    <span className="block text-xs font-medium text-mute">{fmtDate(m.date, locale)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}
