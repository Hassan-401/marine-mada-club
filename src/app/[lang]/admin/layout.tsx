import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { DashboardShell, type NavGroup } from "@/components/dashboard/DashboardShell";
import { ToastProvider } from "@/components/dashboard/Toast";
import { Icon } from "@/components/ui/Icon";
import { adminData } from "@/services/admin";
import { requireRole } from "@/services/auth";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: { default: t.admin.areaAdmin, template: `%s · ${t.admin.areaAdmin}` }, robots: { index: false, follow: false } };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [t, session] = await Promise.all([getDict(), requireRole("admin", "coach", "media")]);
  const n = t.admin.nav;
  const media = session.user.role === "admin" && session.user.adminLevel === "media";
  const isAdmin = session.user.role === "admin" && !media;
  const owner = isAdmin && session.user.adminLevel === "owner";
  const [newMessages, newLeads, newBookings] = isAdmin ? await Promise.all([adminData.newMessages(), adminData.newLeads(), adminData.newActivityBookings()]) : [0, 0, 0];
  // staff logins and site settings are the owner's; office admins see the rest
  const ownerOnly = <T,>(item: T) => (owner ? [item] : []);

  const account: NavGroup = { title: n.account, items: [{ href: "/admin/password", label: n.password, icon: "lock" }] };
  const groups: NavGroup[] = media
    ? [
        {
          title: n.content,
          items: [
            { href: "/admin/media", label: n.media, icon: "image", mobile: true },
            { href: "/admin/news", label: n.news, icon: "list", mobile: true },
          ],
        },
        account,
      ]
    : isAdmin
    ? [
        {
          items: [
            { href: "/admin", label: n.overview, icon: "grid", mobile: true },
            { href: "/admin/finance", label: n.finance, icon: "wallet", mobile: true },
            { href: "/admin/leads", label: n.leads, icon: "flag", badge: newLeads, mobile: true },
            { href: "/admin/activities", label: n.activities, icon: "star", badge: newBookings },
          ],
        },
        {
          title: n.people,
          items: [
            { href: "/admin/players", label: n.players, icon: "user", mobile: true },
            { href: "/admin/parents", label: n.parents, icon: "users" },
            ...ownerOnly({ href: "/admin/coaches", label: n.coaches, icon: "whistle" as const }),
            { href: "/admin/staff", label: n.staff, icon: "users" },
          ],
        },
        {
          title: n.squads,
          items: [
            { href: "/admin/teams", label: n.teams, icon: "shield" },
            { href: "/admin/training", label: n.training, icon: "calendar", mobile: true },
            { href: "/admin/assessments", label: n.assessments, icon: "trend" },
          ],
        },
        {
          title: n.competition,
          items: [
            { href: "/admin/matches", label: n.matches, icon: "ball" },
            { href: "/admin/tournaments", label: n.tournaments, icon: "trophy" },
          ],
        },
        {
          title: n.content,
          items: [
            { href: "/admin/media", label: n.media, icon: "image" },
            { href: "/admin/news", label: n.news, icon: "list" },
            { href: "/admin/notifications", label: n.notifications, icon: "bell" },
            { href: "/admin/messages", label: n.messages, icon: "mail", badge: newMessages },
            ...ownerOnly({ href: "/admin/accounts", label: n.accounts, icon: "lock" as const }),
            ...ownerOnly({ href: "/admin/settings", label: n.settings, icon: "settings" as const }),
          ],
        },
        account,
      ]
    : [
        { items: [{ href: "/admin", label: n.overview, icon: "grid", mobile: true }] },
        {
          title: n.mySquads,
          items: [
            { href: "/admin/players", label: n.players, icon: "user", mobile: true },
            { href: "/admin/training", label: n.training, icon: "calendar", mobile: true },
            { href: "/admin/assessments", label: n.assessments, icon: "trend", mobile: true },
          ],
        },
        account,
      ];

  return (
    <ToastProvider>
      <DashboardShell
        area={isAdmin || media ? t.admin.areaAdmin : t.admin.areaCoach}
        groups={groups}
        user={{ name: session.user.name, avatar: session.user.avatar, role: media ? t.admin.mediaRole : isAdmin ? (owner ? t.admin.owner : t.admin.office) : (session.coach?.title ?? t.enums.role.coach) }}
        topRight={
          <Link href="/" className="flex h-10 items-center gap-2 border border-fg/10 px-3 text-xs font-medium text-fg-dim hover:border-fg/30 hover:text-fg">
            {t.dash.website} <Icon name="arrowUpRight" size={13} />
          </Link>
        }
      >
        {children}
      </DashboardShell>
    </ToastProvider>
  );
}
