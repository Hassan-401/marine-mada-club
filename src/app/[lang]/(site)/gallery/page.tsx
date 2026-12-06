import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { GalleryBrowser } from "@/components/media/GalleryBrowser";
import { getGallery } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.gallery.metaTitle, description: t.pages.gallery.metaDesc, path: "/gallery", image: "squad-photo", locale });
}

export default async function GalleryPage() {
  const [{ t }, items] = await Promise.all([getI18n(), getGallery()]);
  const G = t.pages.gallery;
  return (
    <>
      <PageHero eyebrow={G.eyebrow} title={G.title} lead={G.lead} crumbs={[{ name: G.crumb, path: "/gallery" }]} />
      <Container className="pb-16 md:pb-24">
        <GalleryBrowser items={items} />
      </Container>
    </>
  );
}
