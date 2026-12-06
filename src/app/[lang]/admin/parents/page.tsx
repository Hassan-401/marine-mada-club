import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData, lookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { ParentsManager } from "@/components/admin/Managers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.parents };
}

export default async function ParentsPage() {
  const t = await getDict();
  const P = t.admin.pages.parents;
  await requireRole("admin");
  const rows = (await adminData.parents()).map((p) => ({ id: p.id, name: p.name, email: p.email ?? "", phone: p.phone, relationship: p.relationship, playerIds: p.playerIds, joinedAt: p.joinedAt }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <ParentsManager rows={rows} players={(await lookups()).players} />
    </div>
  );
}
