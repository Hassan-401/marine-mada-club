import Link from "@/i18n/Link";
import type { Program } from "@/types/domain";
import { Container } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/animations/Reveal";
import { getDict } from "@/i18n/server";

/** The club's age categories (البراعم → النخبة) right under the hero, each linking to its group. */
export async function CategoriesSection({ programs }: { programs: Program[] }) {
  const t = await getDict();
  const C = t.home.categories;
  const named = programs.filter((p) => p.category);
  if (!named.length) return null;
  return (
    <section className="relative border-b border-fg/10 py-10 md:py-14" aria-labelledby="categories">
      <Container>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{C.eyebrow}</p>
            <h2 id="categories" className="mt-2 font-display text-2xl sm:text-3xl">
              {C.title}
            </h2>
          </div>
        </div>
        <Reveal as="ul" stagger={0.05} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {named.map((p) => (
            <li key={p.id} data-reveal>
              <Link href={`/programs/${p.slug}`} className="card group flex h-full flex-col p-4 transition-shadow duration-300 hover:shadow-lg sm:p-5">
                <span className="h-1 w-8 rounded-full" style={{ background: p.color || "var(--color-accent)" }} />
                <span className="mt-4 font-display text-xl leading-tight sm:text-2xl">{p.category}</span>
                <span className="mt-1 text-sm text-fg-dim">{p.name}</span>
                <span className="mt-auto flex items-center gap-1 pt-4 text-xs font-semibold text-accent">
                  {t.common.readMore}
                  <Icon name="arrow" size={12} className="transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
