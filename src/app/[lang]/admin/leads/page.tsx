import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { LeadsBoard } from "@/components/admin/LeadsBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.leads };
}

export default async function LeadsPage() {
  const [t] = await Promise.all([getDict(), requireRole("admin")]);
  const P = t.admin.pages.leads;
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <LeadsBoard rows={await adminData.leads()} />
    </div>
  );
}
