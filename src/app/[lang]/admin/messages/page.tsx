import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { MessagesInbox } from "@/components/admin/MessagesInbox";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.messages };
}

export default async function MessagesPage() {
  const t = await getDict();
  const P = t.admin.pages.messages;
  await requireRole("admin");
  const rows = await adminData.messages();
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <MessagesInbox rows={rows} />
    </div>
  );
}
