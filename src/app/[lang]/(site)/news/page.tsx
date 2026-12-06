import type { Metadata } from "next";
import { ComingSoon } from "@/components/public/ComingSoon";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { NewsCard } from "@/components/public/NewsCard";
import { getNews } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.news.metaTitle, description: t.pages.news.metaDesc, path: "/news", locale });
}

export default async function NewsPage() {
  const [{ t }, news] = await Promise.all([getI18n(), getNews()]);
  return (
    <>
      <PageHero eyebrow={t.pages.news.eyebrow} title={t.pages.news.title} crumbs={[{ name: t.pages.news.crumb, path: "/news" }]} />
      <Container className="pb-16 md:pb-24">
        {news.length === 0 && <ComingSoon />}
        <Reveal as="ul" stagger={0.05} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {news.map((a) => (
            <li key={a.id} data-reveal>
              <NewsCard article={a} />
            </li>
          ))}
        </Reveal>
      </Container>
    </>
  );
}
