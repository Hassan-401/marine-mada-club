import Link from "@/i18n/Link";
import type { NewsArticle } from "@/types/domain";
import { Img } from "@/components/ui/Img";
import { fmtDate } from "@/lib/time";
import { cn } from "@/lib/cn";
import { getI18n } from "@/i18n/server";

/** News card: image on top, category, date and headline below it. */
export async function NewsCard({ article, className }: { article: NewsArticle; className?: string }) {
  const { locale, t } = await getI18n();
  return (
    <article className={cn("card group relative flex h-full flex-col transition-shadow duration-300 hover:shadow-lg", className)}>
      <div className="aspect-[16/10] overflow-hidden">
        <Img slug={article.image} alt="" sizes="(min-width:1024px) 300px, 50vw" className="h-full w-full" imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-mute">
          <span className="font-semibold text-accent">{t.enums.newsCategory[article.category]}</span>
          <span aria-hidden>·</span>
          <time dateTime={article.date}>{fmtDate(article.date, locale)}</time>
        </p>
        <h3 className="mt-2 line-clamp-3 font-display text-sm leading-snug transition-colors group-hover:text-accent sm:text-base">
          <Link href={`/news/${article.slug}`} className="after:absolute after:inset-0">
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 hidden text-sm leading-relaxed text-fg-dim sm:block">{article.excerpt}</p>
      </div>
    </article>
  );
}
