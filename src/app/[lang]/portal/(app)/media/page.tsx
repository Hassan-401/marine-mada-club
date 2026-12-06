import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { PageHeader } from "@/components/dashboard/ui";
import { GalleryBrowser } from "@/components/media/GalleryBrowser";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.media };
}

export default async function MediaPage() {
  const [t, { session, child }] = await Promise.all([getDict(), getPlayerContext()]);
  const d = await childData(session, child.id);
  const M = t.portal.media;
  const name = child.firstName;
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow={tf(M.eyebrow, { name })} title={M.title} description={tf(M.desc, { name })} />
      <p data-dash className="mb-6 flex items-center gap-2 border border-fg/10 bg-paper-850 px-4 py-3 text-sm text-fg-dim">
        <Icon name="lock" size={15} className="text-accent" />
        {M.note}
      </p>
      <div data-dash>
        <GalleryBrowser items={d.media} lockBadges emptyText={tf(M.empty, { name })} />
      </div>
    </div>
  );
}
