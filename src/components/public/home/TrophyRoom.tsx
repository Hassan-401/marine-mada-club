import type { Trophy } from "@/types/domain";
import { Container, SectionHeading } from "@/components/ui/Section";
import { ArrowLink } from "@/components/ui/Button";
import { Reveal } from "@/components/animations/Reveal";
import { TrophyArt } from "@/components/public/TrophyArt";
import { getDict } from "@/i18n/server";

/** Trophy cabinet: one uniform grid — every card the same size. */
export async function TrophyRoom({ trophies, limit, showLink = true }: { trophies: Trophy[]; limit?: number; showLink?: boolean }) {
  const t = await getDict();
  const tr = t.trophies;
  const list = limit ? trophies.slice(0, limit) : trophies;
  return (
    <section className="theme-dark relative bg-[radial-gradient(90%_70%_at_50%_0%,#4a0e1a_0%,#14080b_75%)] py-16 md:py-24" aria-labelledby="trophies">
      <Container>
        <SectionHeading eyebrow={tr.eyebrow} title={tr.title} lead={tr.lead} action={showLink ? <ArrowLink href="/tournaments">{tr.link}</ArrowLink> : undefined} />
        <Reveal as="ul" stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {list.map((tp) => (
            <li key={tp.id} data-reveal className="card flex h-full flex-col items-center p-4 text-center transition-colors duration-300 hover:border-gold/40 sm:p-6">
              <div className="flex h-24 items-end justify-center sm:h-32">
                <TrophyArt kind={tp.kind} className="h-full w-auto" />
              </div>
              <p className="mt-4 text-xs font-medium text-gold">{tp.year}</p>
              <h3 className="mt-1 font-display text-sm leading-snug sm:text-base">{tp.title}</h3>
              <p className="mt-1 text-xs text-mute">{tp.subtitle}</p>
            </li>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
