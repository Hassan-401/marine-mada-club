import type { Metadata } from "next";
import { getPlayerContext, childCalendar } from "@/services/portal";
import { PageHeader } from "@/components/dashboard/ui";
import { ScheduleList } from "@/components/portal/ScheduleList";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.schedule };
}

export default async function SchedulePage() {
  const [t, { session, child }] = await Promise.all([getDict(), getPlayerContext()]);
  const events = await childCalendar(session, child.id);
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader eyebrow={child.firstName} title={t.portal.schedule.title} description={t.portal.schedule.desc} />
      <ScheduleList events={events} childName={child.firstName} />
    </div>
  );
}
