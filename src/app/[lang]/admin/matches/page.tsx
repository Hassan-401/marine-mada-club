import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData, lookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { MatchesAdmin } from "@/components/admin/MatchesAdmin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.matches };
}

export default async function MatchesAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.matches;
  await requireRole("admin");
  const [teams, matches, players] = await Promise.all([lookups().then((l) => l.teams), adminData.matches(), adminData.players()]);
  const rows = [...matches]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((m) => ({
      id: m.id,
      slug: m.slug,
      teamId: m.teamId,
      team: teams.find((t) => t.id === m.teamId)?.ageGroup ?? "—",
      opponent: m.opponent,
      competition: m.competition,
      date: m.date,
      venue: m.venue,
      home: m.home ? "home" : "away",
      status: m.status,
      score: m.score ? `${m.score.us}–${m.score.them}` : "",
    }));
  const rosters = Object.fromEntries(teams.map((t) => [t.id, players.filter((p) => p.teamId === t.id).map((p) => `${p.firstName} ${p.lastName}`)]));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <MatchesAdmin rows={rows} teams={teams} rosters={rosters} />
    </div>
  );
}
