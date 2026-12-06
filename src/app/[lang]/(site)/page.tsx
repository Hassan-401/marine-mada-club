import type { Metadata } from "next";
import { HeroIntro } from "@/components/public/home/HeroIntro";
import { AboutSection } from "@/components/public/home/AboutSection";
import { ProgramsSection } from "@/components/public/home/ProgramsSection";
import { CategoriesSection } from "@/components/public/home/CategoriesSection";
import { PortalSection } from "@/components/public/home/PortalSection";
import { WeeklySchedule } from "@/components/public/home/WeeklySchedule";
import { TrophyRoom } from "@/components/public/home/TrophyRoom";
import { FixturesTable } from "@/components/public/matches/FixturesTable";
import { CoachCard } from "@/components/public/CoachCard";
import { NewsCard } from "@/components/public/NewsCard";
import { LocationBlock, hasClubLocation } from "@/components/public/LocationBlock";
import { ClubFilm } from "@/components/public/home/ClubFilm";
import { Container, SectionHeading } from "@/components/ui/Section";
import { ArrowLink } from "@/components/ui/Button";
import { Reveal } from "@/components/animations/Reveal";
import { getClubFilm, getCoaches, getLookups, getMatchStrip, getNews, getNextMatch, getPrograms, getTrophies, getWeeklySchedule } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { alternates } from "@/lib/seo";
import { fmt, timeOfIso } from "@/lib/time";

/** Team photos the hero background rotates through after the film. */
const HERO_STILLS = ["squad-photo", "team-talk", "bench-kids", "senior-match"];

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  return { alternates: alternates("/", locale) };
}

export default async function HomePage() {
  const [{ locale, t }, next, strip, programs, coaches, trophies, news, schedule, look] = await Promise.all([
    getI18n(),
    getNextMatch(),
    getMatchStrip(),
    getPrograms(),
    getCoaches(),
    getTrophies(),
    getNews(),
    getWeeklySchedule(""),
    getLookups(),
  ]);
  const film = await getClubFilm();
  const h = t.home;

  return (
    <>
      <HeroIntro
        stills={HERO_STILLS}
        nextMatch={
          next
            ? {
                label: `${look.team(next.teamId).ageGroup} ${t.common.vs} ${next.opponent}`,
                when: `${fmt(next.date, { weekday: "short", day: "numeric", month: "short" }, locale)} · ${timeOfIso(next.date, locale)}`,
                href: `/matches/${next.slug}`,
              }
            : null
        }
      />

      <CategoriesSection programs={programs} />
      <ClubFilm {...film} />
      <AboutSection />
      <ProgramsSection programs={programs} />
      <PortalSection />
      {schedule.team && schedule.week.length > 0 && <WeeklySchedule team={schedule.team} week={schedule.week} />}

      {/* Fixtures & results: last result · next match · the one after (once there are matches) */}
      {strip.matches.length > 0 && (
      <section className="relative py-16 md:py-24" aria-labelledby="matches">
        <Container>
          <SectionHeading eyebrow={h.matches.eyebrow} title={h.matches.title} lead={h.matches.lead} action={<ArrowLink href="/matches">{h.matches.link}</ArrowLink>} />
          <Reveal className="mt-10">
            <FixturesTable matches={strip.matches} team={look.team} highlightId={strip.nextId} caption={h.matches.title} />
          </Reveal>
        </Container>
      </section>
      )}

      {trophies.length > 0 && <TrophyRoom trophies={trophies} limit={4} />}

      {/* Coaches */}
      <section className="relative py-16 md:py-24" aria-labelledby="coaches">
        <Container>
          <SectionHeading eyebrow={h.coaches.eyebrow} title={h.coaches.title} lead={h.coaches.lead} action={<ArrowLink href="/coaches">{h.coaches.link}</ArrowLink>} />
          <Reveal as="ul" stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {coaches.slice(0, 5).map((c) => (
              <li key={c.id} data-reveal>
                <CoachCard coach={c} teams={c.teamIds.map((id) => look.team(id).ageGroup)} />
              </li>
            ))}
          </Reveal>
        </Container>
      </section>

      {/* News (once published) */}
      {news.length > 0 && (
      <section className="relative bg-paper-900 py-16 md:py-24" aria-labelledby="news">
        <Container>
          <SectionHeading eyebrow={h.news.eyebrow} title={h.news.title} action={<ArrowLink href="/news">{h.news.link}</ArrowLink>} />
          <Reveal as="ul" stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {news.slice(0, 4).map((a) => (
              <li key={a.id} data-reveal>
                <NewsCard article={a} />
              </li>
            ))}
          </Reveal>
        </Container>
      </section>
      )}

      {/* Location (once the club has set it in Admin → Site settings) */}
      {(await hasClubLocation(locale)) && (
        <section className="relative py-16 md:py-24" aria-labelledby="location">
          <Container>
            <SectionHeading eyebrow={h.location.eyebrow} title={h.location.title} className="mb-10" />
            <LocationBlock />
          </Container>
        </section>
      )}
    </>
  );
}
