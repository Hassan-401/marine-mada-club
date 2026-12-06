import { Container, SectionHeading } from "@/components/ui/Section";
import { ArrowLink } from "@/components/ui/Button";
import { Counter } from "@/components/animations/Counter";
import { Reveal } from "@/components/animations/Reveal";
import { LazyVideo } from "@/components/ui/Video";
import { getDict } from "@/i18n/server";

export async function AboutSection() {
  const t = await getDict();
  const a = t.home.about;
  return (
    <section className="relative py-16 md:py-24" aria-labelledby="about-title">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading eyebrow={a.eyebrow} title={a.title} />
            <Reveal className="mt-6 flex flex-col gap-4 leading-relaxed text-fg-dim">
              <p>{a.p1}</p>
              <p>{a.p2}</p>
            </Reveal>
            <Reveal className="mt-6" delay={0.1}>
              <ArrowLink href="/about">{a.link}</ArrowLink>
            </Reveal>
          </div>
          <Reveal className="card aspect-[4/3] w-full">
            <LazyVideo name="drills" label={a.videoLabel} />
          </Reveal>
        </div>

        {/* Academy-wide figures — no individual player data */}
        <dl className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {t.academy.stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06} className="card flex h-full flex-col p-4 sm:p-6">
              <dt className="text-xs font-medium text-mute sm:text-sm">{s.label}</dt>
              <dd className="mt-1">
                <Counter value={s.value} suffix={s.suffix} className="block font-display text-3xl text-accent tabular sm:text-4xl" />
                <span className="mt-1 block text-xs leading-relaxed text-mute">{s.sub}</span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </Container>
    </section>
  );
}
