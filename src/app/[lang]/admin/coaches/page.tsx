import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireOwner } from "@/services/auth";
import { adminData, lookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { CoachesManager } from "@/components/admin/Managers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.coaches };
}

export default async function CoachesAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.coaches;
  await requireOwner();
  const rows = (await adminData.coaches()).map((c) => ({ id: c.id, userId: c.userId, avatar: c.avatar, name: c.name, title: c.title, phone: c.phone, email: c.email, photo: c.photo, yearsExperience: c.yearsExperience, licenses: c.licenses, teamIds: c.teamIds }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <CoachesManager rows={rows} teams={(await lookups()).teams} />
    </div>
  );
}
