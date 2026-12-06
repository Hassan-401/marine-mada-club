import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { DashboardShell, type NavGroup } from "@/components/dashboard/DashboardShell";
import { PlayerBadge } from "@/components/portal/PlayerBadge";
import { Icon } from "@/components/ui/Icon";
import { ToastProvider } from "@/components/dashboard/Toast";
import { childData, getPlayerContext } from "@/services/portal";
import { tf } from "@/i18n/config";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: { default: t.portal.area, template: `%s · ${t.portal.area}` }, robots: { index: false, follow: false } };
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const [t, { session, child }] = await Promise.all([getDict(), getPlayerContext()]);
  const { unread, team } = await childData(session, child.id);
  const n = t.portal.nav;

  const groups: NavGroup[] = [
    {
      items: [
        { href: "/portal", label: n.dashboard, icon: "home", mobile: true },
        { href: "/portal/development", label: n.development, icon: "trend", mobile: true },
        { href: "/portal/goals", label: n.goals, icon: "target" },
        { href: "/portal/feedback", label: n.feedback, icon: "message" },
      ],
    },
    {
      title: n.activity,
      items: [
        { href: "/portal/schedule", label: n.schedule, icon: "calendar", mobile: true },
        { href: "/portal/attendance", label: n.attendance, icon: "check" },
        { href: "/portal/matches", label: n.matches, icon: "ball" },
        { href: "/portal/media", label: n.media, icon: "image", mobile: true },
      ],
    },
    {
      title: n.account,
      items: [
        { href: "/portal/profile", label: n.profile, icon: "user" },
        { href: "/portal/notifications", label: n.notifications, icon: "bell", badge: unread },
        { href: "/portal/password", label: n.password, icon: "lock" },
      ],
    },
  ];

  return (
    <ToastProvider>
    <DashboardShell
      area={t.portal.area}
      groups={groups}
      user={{ name: session.user.name, role: t.portal.playerRole, avatar: session.user.avatar }}
      sidebarTop={<PlayerBadge number={child.number} name={`${child.firstName} ${child.lastName}`} meta={`${team?.ageGroup ?? "—"} · ${t.enums.position[child.position]}`} />}
      topRight={
        <>
          <Link href="/portal/notifications" className="relative grid h-10 w-10 place-items-center border border-fg/10 hover:border-fg/30" aria-label={tf(t.portal.notificationsAria, { n: unread })}>
            <Icon name="bell" size={17} />
            {unread > 0 && <span className="absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 font-mono text-xs text-paper-950">{unread}</span>}
          </Link>
          <Link href="/" className="hidden h-10 items-center gap-2 border border-fg/10 px-3 text-xs font-medium text-fg-dim hover:border-fg/30 hover:text-fg sm:flex">
            {t.dash.website} <Icon name="arrowUpRight" size={13} />
          </Link>
        </>
      }
    >
      {children}
    </DashboardShell>
    </ToastProvider>
  );
}
