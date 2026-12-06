import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { adminData, mediaLookups } from "@/services/admin";
import { PageHeader } from "@/components/dashboard/ui";
import { MediaLibrary } from "@/components/admin/MediaLibrary";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.media };
}

export default async function MediaAdminPage() {
  const t = await getDict();
  const P = t.admin.pages.media;
  await requireRole("admin", "media");
  const [l, items] = await Promise.all([mediaLookups(), adminData.media()]);
  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <MediaLibrary items={items} players={l.players} teams={l.teams} />
    </div>
  );
}
