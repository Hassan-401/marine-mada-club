import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { Container } from "@/components/ui/Section";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { Reveal } from "@/components/animations/Reveal";
import { NewsCard } from "@/components/public/NewsCard";
import { getArticle, getNews } from "@/services/public";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { JsonLd, articleLd, breadcrumbLd, pageMeta } from "@/lib/seo";
import { fmtDate } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ locale }, a] = await Promise.all([getI18n(), getArticle((await params).slug)]);
  if (!a) return {};
  const meta = pageMeta({ title: a.title, description: a.excerpt, path: `/news/${a.slug}`, image: a.image, locale });
  return { ...meta, openGraph: { ...meta.openGraph, type: "article", publishedTime: a.date } };
}

export default async function ArticlePage({ params }: Props) {
  const [{ locale, t }, a] = await Promise.all([getI18n(), getArticle((await params).slug)]);
  if (!a) notFound();
  const more = (await getNews()).filter((n) => n.slug !== a.slug).slice(0, 3);

  return (
    <article>
      <JsonLd data={articleLd(a, locale)} />
      <JsonLd
        data={breadcrumbLd(
          [
            { name: t.common.home, path: "/" },
            { name: t.pages.news.crumb, path: "/news" },
            { name: a.title, path: `/news/${a.slug}` },
          ],
          locale,
        )}
      />
      <header className="mx-auto max-w-[820px] px-[var(--gutter)] pb-8 pt-[calc(var(--nav-h)+2.5rem)]">
        <Link href="/news" className="inline-flex items-center gap-2 text-sm text-mute hover:text-fg">
          <Icon name="arrowLeft" size={13} /> {t.news.all}
        </Link>
        <p className="mt-6 text-sm">
          <span className="font-semibold text-accent">{t.enums.newsCategory[a.category]}</span>
          <span className="text-mute">
            {" "}
            · <time dateTime={a.date}>{fmtDate(a.date, locale)}</time> · {tf(t.news.minRead, { n: a.readMinutes })} · {a.author}
          </span>
        </p>
        <SplitReveal as="h1" immediate className="mt-3 font-display text-giant">
          {a.title}
        </SplitReveal>
        <Reveal delay={0.2} className="mt-4 max-w-[62ch] text-lg leading-relaxed text-fg-dim">
          {a.excerpt}
        </Reveal>
      </header>
      <div className="mx-auto max-w-[820px] px-[var(--gutter)]">
        <div className="card aspect-[16/9]">
          <Img slug={a.image} sizes="(min-width:860px) 780px, 100vw" priority className="h-full w-full" />
        </div>
      </div>
      <div className="mx-auto max-w-[820px] px-[var(--gutter)] py-10 md:py-14">
        <div className="flex flex-col gap-5 text-[1.05rem] leading-[1.8] text-fg-dim rtl:leading-[2]">
          {a.body.map((b, i) =>
            b.type === "h2" ? (
              <h2 key={i} className="mt-4 font-display text-big text-fg">
                {b.text}
              </h2>
            ) : b.type === "quote" ? (
              <blockquote key={i} className="my-2 border-s-2 border-accent ps-5 text-lg text-fg">
                {b.text}
              </blockquote>
            ) : (
              <p key={i}>{b.text}</p>
            ),
          )}
        </div>
      </div>
      <section className="border-t border-fg/10 bg-paper-900 py-14">
        <Container>
          <p className="mb-6 font-display text-big">{t.news.more}</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {more.map((n) => (
              <NewsCard key={n.id} article={n} />
            ))}
          </div>
        </Container>
      </section>
    </article>
  );
}
