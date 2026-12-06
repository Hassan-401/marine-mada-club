import Link from "@/i18n/Link";
import type { Match, Team } from "@/types/domain";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { fmt, timeOfIso } from "@/lib/time";
import { cn } from "@/lib/cn";

/**
 * Fixtures & results as a plain table. Our side is always written first;
 * finished games show the score with a W/D/L chip, upcoming ones the kick-off.
 */
export async function FixturesTable({ matches, team, highlightId, caption }: { matches: Match[]; team: (id: string) => Team; highlightId?: string; caption?: string }) {
  const { locale, t } = await getI18n();
  const F = t.fixtures;
  return (
    <div className="card">
      <table className="w-full border-collapse text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-paper-900 text-xs text-mute">
          <tr className="text-start">
            <th scope="col" className="px-3 py-3 text-start font-medium sm:px-5">{F.date}</th>
            <th scope="col" className="px-3 py-3 text-start font-medium">{F.match}</th>
            <th scope="col" className="hidden px-3 py-3 text-start font-medium md:table-cell">{F.competition}</th>
            <th scope="col" className="hidden px-3 py-3 text-start font-medium sm:table-cell">{F.venue}</th>
            <th scope="col" className="px-3 py-3 text-end font-medium sm:px-5">{F.result}</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((m) => {
            const tm = team(m.teamId);
            const next = m.id === highlightId;
            const s = m.score;
            const o = s ? (s.us > s.them ? "W" : s.us < s.them ? "L" : "D") : null;
            return (
              <tr key={m.id} className={cn("border-t border-fg/[0.07] align-middle transition-colors hover:bg-fg/[0.02]", next && "bg-accent/[0.05]")}>
                <td className="whitespace-nowrap px-3 py-3.5 sm:px-5">
                  <span className="block font-medium">{fmt(m.date, { day: "numeric", month: "short" }, locale)}</span>
                  <span className="block text-xs text-mute">{fmt(m.date, { weekday: "short" }, locale)}</span>
                </td>
                <td className="px-3 py-3.5">
                  {next && <span className="mb-1 inline-block rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-semibold text-on-accent">{F.next}</span>}
                  <Link href={`/matches/${m.slug}`} className="block font-semibold hover:text-accent">
                    {tf(F.line, { team: tm.ageGroup, opponent: m.opponent })}
                  </Link>
                  <span className="block text-xs text-mute md:hidden">{m.competition}</span>
                </td>
                <td className="hidden px-3 py-3.5 text-fg-dim md:table-cell">{m.competition}</td>
                <td className="hidden px-3 py-3.5 text-fg-dim sm:table-cell">{m.home ? t.common.homeMatch : t.common.away}</td>
                <td className="whitespace-nowrap px-3 py-3.5 text-end sm:px-5">
                  {s && o ? (
                    <span className="inline-flex items-center gap-2">
                      <span dir="ltr" className="font-semibold tabular">
                        {s.us} – {s.them}
                      </span>
                      <span className={cn("grid h-6 w-6 place-items-center rounded-full text-[0.7rem] font-semibold text-white", o === "W" ? "bg-present" : o === "L" ? "bg-absent" : "bg-mute")} title={t.enums.outcome[o === "W" ? "Win" : o === "L" ? "Loss" : "Draw"]}>
                        {t.enums.outcomeShort[o]}
                      </span>
                    </span>
                  ) : (
                    <span className="font-medium text-accent">{timeOfIso(m.date, locale)}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

