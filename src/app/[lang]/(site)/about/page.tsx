import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { Counter } from "@/components/animations/Counter";
import { Img } from "@/components/ui/Img";
import { LazyVideo } from "@/components/ui/Video";
import { LinkButton } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { CATEGORY_COLOR } from "@/components/charts/palette";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.about.metaTitle, description: t.pages.about.metaDesc, path: "/about", image: "squad-photo", locale });
}

const PILLARS = ["technical", "physical", "tactical", "mental"] as const;

export default async function AboutPage() {
  const { t } = await getI18n();
  const a = t.pages.about;
  return (
    <>
      <PageHero eyebrow={a.eyebrow} title={a.title} lead={a.lead} crumbs={[{ name: a.crumb, path: "/about" }]} />

      {/* Story */}
      <section className="pb-16 md:pb-24">
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading eyebrow={a.storyEyebrow} title={a.storyTitle} />
            <Reveal className="mt-6 flex flex-col gap-4 leading-relaxed text-fg-dim">
              <p>{a.story1}</p>
              <p>{a.story2}</p>
              <blockquote className="border-s-2 border-accent ps-4 text-fg">
                <p>&ldquo;{a.quote}&rdquo;</p>
                <footer className="mt-2 text-sm text-mute">{a.quoteBy}</footer>
              </blockquote>
            </Reveal>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Reveal className="card col-span-2 aspect-[16/9]">
              <LazyVideo name="tactics-class" label={a.videoLabel} />
            </Reveal>
            <Reveal className="card aspect-[4/3]" delay={0.1}>
              <Img slug="coach-watching" sizes="300px" className="h-full w-full" />
            </Reveal>
            <Reveal className="card aspect-[4/3]" delay={0.15}>
              <Img slug="indoor-drill" sizes="300px" className="h-full w-full" />
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Pillars */}
      <section className="bg-paper-900 py-16 md:py-24">
        <Container>
          <SectionHeading eyebrow={a.curriculumEyebrow} title={a.curriculumTitle} lead={a.curriculumLead} />
          <Reveal as="ol" stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {PILLARS.map((key) => (
              <li key={key} data-reveal className="card flex h-full flex-col p-4 sm:p-6">
                <span className="h-1 w-8 rounded-full" style={{ background: CATEGORY_COLOR[key] }} />
                <h3 className="mt-4 font-display text-base sm:text-lg">{t.enums.skillCategory[key]}</h3>
                <p className="mt-2 text-xs leading-relaxed text-fg-dim sm:text-sm">{a.pillars[key]}</p>
              </li>
            ))}
          </Reveal>
        </Container>
      </section>

      {/* Numbers */}
      <section className="py-16 md:py-24">
        <Container>
          <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {t.academy.stats.map((s) => (
              <Reveal key={s.label} className="card flex h-full flex-col p-4 sm:p-6">
                <dt className="text-xs font-medium text-mute sm:text-sm">{s.label}</dt>
                <dd className="mt-1">
                  <Counter value={s.value} suffix={s.suffix} className="block font-display text-3xl text-accent sm:text-4xl" />
                  <span className="mt-1 block text-xs text-mute">{s.sub}</span>
                </dd>
              </Reveal>
            ))}
          </dl>
        </Container>
      </section>

      {/* Timeline (only once the club has published its history) */}
      {t.academy.timeline.length > 0 && (
      <section className="pb-16 md:pb-24">
        <Container>
          <SectionHeading eyebrow={a.timelineEyebrow} title={a.timelineTitle} />
          <ol className="card mt-10">
            {t.academy.timeline.map((tl) => (
              <Reveal as="li" key={tl.year} className="grid gap-1 border-b border-fg/[0.07] p-4 last:border-0 sm:grid-cols-[96px_200px_1fr] sm:items-baseline sm:gap-6 sm:px-6">
                <span className="font-display text-lg text-accent">{tl.year}</span>
                <span className="font-semibold">{tl.title}</span>
                <span className="text-sm leading-relaxed text-fg-dim">{tl.text}</span>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>
      )}

      {/* Values */}
      <section className="bg-paper-900 py-16 md:py-24">
        <Container>
          <SectionHeading eyebrow={a.promiseEyebrow} title={a.promiseTitle} />
          <Reveal stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {a.values.map((v) => (
              <div key={v.title} data-reveal className="card flex h-full flex-col p-4 sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/[0.08] text-accent">
                  <Icon name={v.icon as IconName} size={18} />
                </span>
                <h3 className="mt-4 font-wide text-sm sm:text-base">{v.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-fg-dim sm:text-sm">{v.text}</p>
              </div>
            ))}
          </Reveal>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/programs">{a.explore}</LinkButton>
            <LinkButton href="/coaches" variant="outline">
              {a.meet}
            </LinkButton>
          </div>
        </Container>
      </section>
    </>
  );
}
