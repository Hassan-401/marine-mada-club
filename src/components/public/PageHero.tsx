import Link from "@/i18n/Link";
import type { ReactNode } from "react";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { Reveal } from "@/components/animations/Reveal";
import { Img } from "@/components/ui/Img";
import { JsonLd, breadcrumbLd } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { getI18n } from "@/i18n/server";

/** Inner-page header: breadcrumb, title, lead, optional contained banner image. */
export async function PageHero({
  eyebrow,
  title,
  lead,
  image,
  crumbs,
  children,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  image?: string;
  crumbs: { name: string; path: string }[];
  children?: ReactNode;
  className?: string;
}) {
  const { locale, t } = await getI18n();
  const all = [{ name: t.common.home, path: "/" }, ...crumbs];
  return (
    <section className={cn("relative", className)}>
      <JsonLd data={breadcrumbLd(all, locale)} />
      <div className="mx-auto flex max-w-[1240px] flex-col px-[var(--gutter)] pb-10 pt-[calc(var(--nav-h)+2rem)] md:pb-14 md:pt-[calc(var(--nav-h)+3.5rem)]">
        <nav aria-label={t.common.breadcrumb} className="mb-6">
          <ol className="flex flex-wrap items-center gap-2 text-xs text-mute">
            {all.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i < all.length - 1 ? (
                  <>
                    <Link href={c.path} className="hover:text-fg">
                      {c.name}
                    </Link>
                    <span aria-hidden>/</span>
                  </>
                ) : (
                  <span aria-current="page" className="text-fg-dim">
                    {c.name}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <Reveal>
          <p className="eyebrow mb-3">{eyebrow}</p>
        </Reveal>
        <SplitReveal as="h1" by="lines" immediate delay={0.1} className="font-display text-giant max-w-[22ch]">
          {title}
        </SplitReveal>
        {lead && (
          <Reveal delay={0.25} className="mt-4 max-w-[62ch] leading-relaxed text-fg-dim md:text-[1.05rem]">
            {lead}
          </Reveal>
        )}
        {children && (
          <Reveal delay={0.35} className="mt-6">
            {children}
          </Reveal>
        )}
        {image && (
          <Reveal delay={0.3} className="card mt-8 aspect-[16/9] sm:aspect-[21/8]">
            <Img slug={image} alt="" sizes="(min-width:1280px) 1200px, 100vw" priority className="h-full w-full" />
          </Reveal>
        )}
      </div>
    </section>
  );
}
