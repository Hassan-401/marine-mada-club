import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData, lookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { TeamsManager } from "@/components/admin/Managers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.teams };
}

export default async function TeamsAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.teams;
  await requireRole("admin");
  const [teams, counts, days] = await Promise.all([adminData.teams(), adminData.teamCounts(), adminData.weeklySessionDays()]);
  const rows = teams.map((t) => ({
    id: t.id,
    name: t.name,
    ageGroup: t.ageGroup,
    headCoachId: t.headCoachId,
    formation: t.formation,
    color: t.color,
    players: counts.get(t.id) ?? 0,
    sessionsPerWeek: days.get(t.id) ?? 0,
  }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <TeamsManager rows={rows} coaches={(await lookups()).coaches} />
    </div>
  );
}
