import type { Metadata } from "next";
import { ComingSoon } from "@/components/public/ComingSoon";
import { PageHero } from "@/components/public/PageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { FixturesTable } from "@/components/public/matches/FixturesTable";
import { getLookups, getMatches } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.matches.metaTitle, description: t.pages.matches.metaDesc, path: "/matches", image: "senior-match", locale });
}

export default async function MatchesPage() {
  const [{ t }, { upcoming, results }, look] = await Promise.all([getI18n(), getMatches(), getLookups()]);
  const M = t.pages.matches;
  return (
    <>
      <PageHero eyebrow={M.eyebrow} title={M.title} lead={M.lead} crumbs={[{ name: M.crumb, path: "/matches" }]} />
      <Container className="flex flex-col gap-14 pb-16 md:pb-24">
        {upcoming.length + results.length === 0 && <ComingSoon />}
        {upcoming.length > 0 && (
        <section aria-labelledby="fixtures">
          <SectionHeading eyebrow={M.fixturesEyebrow} title={M.comingUp} />
          <Reveal className="mt-6">
            <FixturesTable matches={upcoming} team={look.team} highlightId={upcoming[0]?.id} caption={M.comingUp} />
          </Reveal>
        </section>
        )}
        {results.length > 0 && (
        <section aria-labelledby="results">
          <SectionHeading eyebrow={M.resultsEyebrow} title={M.resultsTitle} />
          <Reveal className="mt-6">
            <FixturesTable matches={results} team={look.team} caption={M.resultsTitle} />
          </Reveal>
        </section>
        )}
      </Container>
    </>
  );
}
