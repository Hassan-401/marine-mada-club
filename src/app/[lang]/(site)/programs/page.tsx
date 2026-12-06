import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { ProgramCard } from "@/components/public/ProgramCard";
import { getPrograms } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.programs.metaTitle, description: t.pages.programs.metaDesc, path: "/programs", image: "sprint", locale });
}

export default async function ProgramsPage() {
  const [{ t }, programs] = await Promise.all([getI18n(), getPrograms()]);
  const P = t.pages.programs;
  return (
    <>
      <PageHero eyebrow={P.eyebrow} title={P.title} lead={P.lead} crumbs={[{ name: P.crumb, path: "/programs" }]} />

      <Container className="pb-16 md:pb-24">
        <Reveal as="ul" stagger={0.06} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {programs.map((p) => (
            <li key={p.slug} data-reveal>
              <ProgramCard program={p} />
            </li>
          ))}
        </Reveal>
      </Container>
    </>
  );
}
