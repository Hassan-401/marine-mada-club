import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData, lookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { TournamentsManager } from "@/components/admin/Managers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.tournaments };
}

export default async function TournamentsAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.tournaments;
  await requireRole("admin");
  const rows = (await adminData.tournaments()).map((t) => ({ id: t.id, name: t.name, startDate: t.startDate, endDate: t.endDate, location: t.location, teamIds: t.teamIds, result: t.result, resultKey: ["Upcoming", "Champions", "Runners-up", "Semi-final"][t.placement] ?? "Upcoming", summary: t.summary }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <TournamentsManager rows={rows} teams={(await lookups()).teams} />
    </div>
  );
}
