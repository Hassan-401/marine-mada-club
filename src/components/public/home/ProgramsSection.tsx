import type { Program } from "@/types/domain";
import { Container, SectionHeading } from "@/components/ui/Section";
import { ArrowLink } from "@/components/ui/Button";
import { Reveal } from "@/components/animations/Reveal";
import { ProgramCard } from "@/components/public/ProgramCard";
import { getDict } from "@/i18n/server";

export async function ProgramsSection({ programs }: { programs: Program[] }) {
  const t = await getDict();
  const h = t.home.programs;
  return (
    <section className="relative bg-paper-900 py-16 md:py-24" aria-labelledby="programs">
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} lead={h.lead} action={<ArrowLink href="/programs">{h.all}</ArrowLink>} />
        <Reveal as="ul" stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {programs.map((p) => (
            <li key={p.slug} data-reveal>
              <ProgramCard program={p} />
            </li>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
