import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { tf } from "@/i18n/config";
import { requireRole } from "@/services/auth";
import { adminData, lookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { NotificationComposer } from "@/components/admin/NotificationComposer";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.notifications };
}

export default async function NotificationsAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.notifications;
  await requireRole("admin");
  const [l, teams, players, parents, notifications, families] = await Promise.all([lookups(), adminData.teams(), adminData.players(), adminData.parents(), adminData.notifications(), adminData.familiesByTeam()]);
  const familiesByTeam = Object.fromEntries(l.teams.map((t) => [t.id, families.get(t.id) ?? 0]));
  const playerTeam = Object.fromEntries(players.map((p) => [p.id, teams.find((t) => t.id === p.teamId)?.ageGroup ?? ""]));
  const label = (n: (typeof notifications)[number]) => {
    const a = n.audience;
    if (a.type === "all") return t.admin.notify.all;
    if (a.type === "team") return tf(t.admin.notify.teamLabel, { name: teams.find((tm) => tm.id === a.teamId)?.ageGroup ?? "" });
    const p = players.find((x) => x.id === a.playerId);
    return p ? `${p.firstName} ${p.lastName}` : t.admin.f.player;
  };
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <NotificationComposer
        teams={l.teams}
        players={l.players}
        playerTeam={playerTeam}
        familiesByTeam={familiesByTeam}
        totalFamilies={parents.length}
        history={notifications.map((n) => ({ ...n, audienceLabel: label(n) }))}
      />
    </div>
  );
}
