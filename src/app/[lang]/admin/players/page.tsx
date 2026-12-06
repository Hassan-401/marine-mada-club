import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { getStaffSession, lookups, playerRows } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { PlayersManager } from "@/components/admin/PlayersManager";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.players };
}

export default async function PlayersPage() {
  const t = await getDict();
  const P = t.admin.pages.players;
  const session = await getStaffSession();
  const rows = (await playerRows(session));
  const l = (await lookups());
  const isAdmin = session.user.role === "admin";
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={isAdmin ? P.eyebrowAdmin : P.eyebrowCoach} title={P.title} description={isAdmin ? P.descAdmin : P.descCoach} />
      <PlayersManager rows={rows.map((r) => ({ ...r, positionLabel: t.enums.position[r.position as keyof typeof t.enums.position] }))} teams={l.teams} coaches={l.coaches} parents={l.parents} isAdmin={isAdmin} />
    </div>
  );
}
