import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireOwner } from "@/services/auth";
import { adminData } from "@/services/admin";
import { getSiteSettings } from "@/services/settings";
import { PageHeader } from "@/components/dashboard/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { CategoriesForm } from "@/components/admin/CategoriesForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).admin.nav.settings };
}

export default async function SettingsPage() {
  const [t] = await Promise.all([getDict(), requireOwner()]);
  const P = t.admin.pages.settings;
  const [settings, media, categories] = await Promise.all([getSiteSettings(), adminData.media(), adminData.categories()]);
  const videos = media
    .filter((m) => m.type === "video" && m.visibility === "public")
    .map((m) => (m.url ? { id: m.id, title: m.title, src: m.url } : { id: m.id, title: m.title, src: `/media/video/${m.src}.mp4`, poster: `/media/video/${m.src}-poster.webp` }));
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.title} description={P.desc} />
      <SettingsForm initial={settings} videos={videos} defaultVideo={{ src: "/media/video/club-film.mp4", poster: "/media/video/club-film-poster.webp" }} />
      <CategoriesForm rows={categories} />
    </div>
  );
}
