import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { NewsManager } from "@/components/admin/Managers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.news };
}

export default async function NewsAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.news;
  await requireRole("admin", "media");
  const rows = (await adminData.news()).map((n) => ({
    id: n.id,
    slug: n.slug,
    title: n.title,
    category: n.category,
    excerpt: n.excerpt,
    body: n.body.map((b) => (b.type === "h2" ? `## ${b.text}` : b.text)).join("\n\n"),
    date: n.date,
    status: n.status,
  }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <NewsManager rows={rows} />
    </div>
  );
}
