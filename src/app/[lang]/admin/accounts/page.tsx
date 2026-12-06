import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { accountsBoard } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { AccountsBoard } from "@/components/admin/AccountsBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.accounts };
}

/** Owner only (accountsBoard re-checks): office and media staff accounts. */
export default async function AccountsPage() {
  const [t, data] = await Promise.all([getDict(), accountsBoard()]);
  const P = t.admin.pages.accounts;
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <AccountsBoard rows={data} />
    </div>
  );
}
