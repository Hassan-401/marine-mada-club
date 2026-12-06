import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { PageHeader } from "@/components/dashboard/ui";
import { NotificationList } from "@/components/portal/NotificationList";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.notifications };
}

export default async function NotificationsPage() {
  const [t, { session, child }] = await Promise.all([getDict(), getPlayerContext()]);
  const d = await childData(session, child.id);
  return (
    <div className="mx-auto max-w-[900px]">
      <PageHeader eyebrow={child.firstName} title={t.portal.notifications.title} description={t.portal.notifications.desc} />
      <NotificationList items={d.notifications} initiallyUnread={d.notifications.filter((n) => !n.readBy.includes(session.user.id)).map((n) => n.id)} />
    </div>
  );
}
