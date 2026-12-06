import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { isOwner, requireRole } from "@/services/auth";
import { adminData } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { ActivitiesBoard } from "@/components/admin/ActivitiesBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.activities };
}

/** Other activities: the owner edits them; owner and office follow the members' bookings up. */
export default async function ActivitiesAdminPage() {
  const [t, session] = await Promise.all([getDict(), requireRole("admin")]);
  const P = t.admin.pages.activities;
  const [activities, bookings] = await Promise.all([adminData.activities(), adminData.activityBookings()]);
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <ActivitiesBoard activities={activities} bookings={bookings} canEdit={isOwner(session)} />
    </div>
  );
}
