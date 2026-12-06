import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { ApplicationsBoard } from "@/components/admin/ApplicationsBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.applications };
}

export default async function RegistrationsPage() {
  const t = await getDict();
  const P = t.admin.pages.applications;
  await requireRole("admin");
  const [apps, programs, teams, players] = await Promise.all([adminData.registrations(), adminData.programs(), adminData.teams(), adminData.players()]);
  const rows = apps.map((r) => ({ ...r, programName: programs.find((p) => p.id === r.programId)?.name ?? "—", playerSlug: players.find((p) => p.id === r.playerId)?.slug }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <ApplicationsBoard rows={rows} teams={teams.map((x) => ({ id: x.id, label: x.name, ageGroup: x.ageGroup, programId: x.programId }))} />
    </div>
  );
}
