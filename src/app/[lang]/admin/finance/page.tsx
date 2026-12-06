import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { financeOverview } from "@/services/finance";
import { PageHeader } from "@/components/dashboard/ui";
import { FinanceBoard } from "@/components/admin/FinanceBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.finance };
}

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [t, , { m }] = await Promise.all([getDict(), requireRole("admin"), searchParams]);
  const P = t.admin.pages.finance;
  const data = await financeOverview(typeof m === "string" ? m : undefined);
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <FinanceBoard data={data} />
    </div>
  );
}
