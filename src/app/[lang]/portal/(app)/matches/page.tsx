import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { Card, PageHeader, Empty } from "@/components/dashboard/ui";
import { NextMatchCard, ResultCard } from "@/components/public/matches/Broadcast";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.matches };
}

export default async function PortalMatchesPage() {
  const [t, { session, child }] = await Promise.all([getDict(), getPlayerContext()]);
  const d = await childData(session, child.id);
  const M = t.portal.matches;
  // match involvement is decided by player id where recorded, names otherwise (both localised consistently)
  const fullName = `${child.firstName} ${child.lastName}`;
  const results = d.matches.filter((m) => m.status === "finished").reverse();
  const upcoming = d.matches.filter((m) => m.status === "upcoming");
  const goals = results.flatMap((m) => m.goals.filter((g) => g.playerId === child.id || g.scorer === fullName)).length;
  const assists = results.flatMap((m) => m.goals.filter((g) => g.assist === fullName)).length;
  const potm = results.filter((m) => m.playerOfTheMatch === fullName).length;

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow={`${d.team.name} · ${child.firstName}`} title={M.title} />
      <div data-dash className="mb-4 grid grid-cols-3 gap-px border border-fg/10 bg-fg/10">
        {(
          [
            [M.goals, goals, "ball"],
            [M.assists, assists, "arrowUpRight"],
            [M.potm, potm, "star"],
          ] as const
        ).map(([k, v, icon]) => (
          <div key={k} className="bg-paper-850 p-5">
            <p className="flex items-center gap-2 text-xs font-medium text-mute">
              <Icon name={icon} size={13} className="text-accent" />
              {k}
            </p>
            <p className="mt-2 font-display text-5xl">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <p data-dash className="eyebrow">
            {M.upcoming}
          </p>
          {upcoming.length ? upcoming.map((m) => <NextMatchCard key={m.id} match={m} team={d.team} />) : <Empty icon="ball" title={M.noUpcoming} />}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <p data-dash className="eyebrow">
            {M.results}
          </p>
          {results.length ? (
            results.map((m) => {
              const involved = m.goals.some((g) => g.playerId === child.id || g.scorer === fullName || g.assist === fullName) || m.playerOfTheMatch === fullName;
              return (
                <div key={m.id} data-dash className="relative">
                  {involved && (
                    <span className="absolute -top-2 end-4 z-10 flex items-center gap-1 bg-accent px-2 py-0.5 text-xs font-medium text-paper-950">
                      <Icon name="star" size={10} /> {tf(M.contributed, { name: child.firstName })}
                    </span>
                  )}
                  <ResultCard match={m} team={d.team} />
                </div>
              );
            })
          ) : (
            <Card>
              <Empty icon="ball" title={M.noResults} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
