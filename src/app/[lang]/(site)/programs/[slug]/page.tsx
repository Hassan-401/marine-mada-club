import { notFound } from "next/navigation";
import { cn } from "@/lib/cn";
import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Img } from "@/components/ui/Img";
import { LazyVideo } from "@/components/ui/Video";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/animations/Reveal";
import { CoachCard } from "@/components/public/CoachCard";
import { ProgramCard } from "@/components/public/ProgramCard";
import { getLookups, getProgram, getPrograms } from "@/services/public";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { JsonLd, courseLd, pageMeta } from "@/lib/seo";
import { fmtTime } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ locale, t }, p] = await Promise.all([getI18n(), getProgram((await params).slug)]);
  if (!p) return {};
  return pageMeta({ title: tf(t.pages.program.metaTitle, { name: p.name, ages: p.ages }), description: p.summary, path: `/programs/${p.slug}`, image: p.image, locale });
}

export default async function ProgramPage({ params }: Props) {
  const [{ locale, t }, p, all, look] = await Promise.all([getI18n(), getProgram((await params).slug), getPrograms(), getLookups()]);
  if (!p) notFound();
  const P = t.pages.program;
  const coaches = p.coachIds.map((id) => look.coach(id)).filter(Boolean);
  const others = all.filter((x) => x.slug !== p.slug);
  // only the facts the club has set (no zeros / blanks)
  const facts = [
    [P.ageGroup, p.ages],
    [P.sessions, p.sessionsPerWeek > 0 ? tf(t.common.perWeekLong, { n: p.sessionsPerWeek }) : ""],
    [P.duration, p.sessionMinutes > 0 ? tf(t.common.minutes, { n: p.sessionMinutes }) : ""],
    [P.squad, p.squadSize],
    [P.fee, p.monthlyFee > 0 ? `${p.monthlyFee.toLocaleString("en")} ${p.currency}` : ""],
  ].filter(([, v]) => v);

  return (
    <>
      <JsonLd data={courseLd(p, locale)} />
      <PageHero eyebrow={p.ages} title={p.name} lead={p.description} crumbs={[{ name: t.pages.programs.crumb, path: "/programs" }, { name: p.name, path: `/programs/${p.slug}` }]} />

      {/* Key facts */}
      <Container>
        <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
          {facts.map(([k, v]) => (
            <div key={k} className="card p-4">
              <dt className="text-xs text-mute">{k}</dt>
              <dd className="mt-1 font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-mute">{P.priceNote}</p>
      </Container>

      {/* Objectives + schedule */}
      <section className="py-16 md:py-20">
        <Container className={cn("grid gap-12", p.schedule.length > 0 && "lg:grid-cols-2")}>
          <div>
            <SectionHeading eyebrow={P.objectivesEyebrow} title={P.objectivesTitle} />
            <Reveal as="ol" stagger={0.05} className="card mt-6">
              {p.objectives.map((o) => (
                <li key={o} data-reveal className="flex gap-3 border-b border-fg/[0.07] px-4 py-3.5 last:border-0 sm:px-5">
                  <Icon name="check" size={16} className="mt-1 shrink-0 text-accent" />
                  <span>{o}</span>
                </li>
              ))}
            </Reveal>
          </div>
          {p.schedule.length > 0 && (
          <div>
            <SectionHeading eyebrow={P.scheduleEyebrow} title={P.scheduleTitle} />
            <Reveal as="ul" stagger={0.05} className="card mt-6">
              {p.schedule.map((s) => (
                <li key={s.day} data-reveal className="flex items-center justify-between gap-4 border-b border-fg/[0.07] px-4 py-3.5 last:border-0 sm:px-5">
                  <div>
                    <p className="font-semibold">{t.enums.weekday[s.day]}</p>
                    <p className="text-sm text-fg-dim">{s.focus}</p>
                  </div>
                  <div className="text-end text-xs text-mute">
                    <p className="flex items-center justify-end gap-1.5 text-fg">
                      <Icon name="clock" size={12} className="text-accent" />
                      {fmtTime(s.time, locale)}
                    </p>
                    <p className="mt-1 flex items-center justify-end gap-1.5">
                      <Icon name="pin" size={12} />
                      {s.location}
                    </p>
                  </div>
                </li>
              ))}
            </Reveal>
            <p className="mt-3 text-sm text-mute">{P.scheduleNote}</p>
          </div>
          )}
        </Container>
      </section>

      {/* Media */}
      <section className="pb-16 md:pb-20">
        <Container>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {p.video && (
              <Reveal className={cn("card col-span-2", p.gallery.length ? "aspect-[16/10] md:row-span-2 md:aspect-auto" : "aspect-[16/9] md:col-span-4")}>
                <LazyVideo name={p.video} label={tf(P.videoLabel, { name: p.name })} />
              </Reveal>
            )}
            {p.gallery.slice(0, 4).map((g, i) => (
              <Reveal key={g} className="card aspect-[4/3]" delay={i * 0.06}>
                <Img slug={g} sizes="(min-width:768px) 300px, 50vw" className="h-full w-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Coaches */}
      {coaches.length > 0 && (
        <section className="bg-paper-900 py-16 md:py-20">
          <Container>
            <SectionHeading eyebrow={P.coachesEyebrow} title={P.coachesTitle} />
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {coaches.map((c) => (
                <li key={c.id}>
                  <CoachCard coach={c} teams={c.teamIds.map((id) => look.team(id).ageGroup)} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* Other programs */}
      <section className="py-16 md:py-20">
        <Container>
          <SectionHeading eyebrow={P.nextProgram} title={t.home.programs.title} />
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <ProgramCard program={o} />
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
