import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { StaffManager } from "@/components/admin/Managers";
import { DepartmentsBoard } from "@/components/admin/DepartmentsBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.staff };
}

/** Club members page: its departments and the people in each. */
export default async function StaffPage() {
  const [t] = await Promise.all([getDict(), requireRole("admin")]);
  const P = t.admin.pages.staff;
  const [staff, departments] = await Promise.all([adminData.staff(), adminData.departments()]);
  const rows = staff.map((s) => ({ id: s.id, name: s.name, title: s.title, phone: s.phone ?? "", departmentId: s.departmentId ?? "", sortOrder: s.sortOrder }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <DepartmentsBoard rows={departments.map((d) => ({ ...d, count: rows.filter((r) => r.departmentId === d.id).length }))} />
      <StaffManager rows={rows} departments={departments.map((d) => ({ id: d.id, label: d.name }))} />
    </div>
  );
}
