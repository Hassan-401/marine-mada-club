import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { MaskReveal } from "@/components/animations/MaskReveal";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { NextMatchCard, ResultCard } from "@/components/public/matches/Broadcast";
import { getLookups, getMatch } from "@/services/public";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { JsonLd, eventLd, pageMeta } from "@/lib/seo";
import { fmtLong } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ locale, t }, m, look] = await Promise.all([getI18n(), getMatch((await params).slug), getLookups()]);
  if (!m) return {};
  const tm = look.team(m.teamId);
  const title = m.score ? `${tm.ageGroup} ${m.score.us}–${m.score.them} ${m.opponent}` : `${tm.ageGroup} ${t.common.vs} ${m.opponent}`;
  return pageMeta({ title, description: m.report ?? `${tm.name} ${t.common.vs} ${m.opponent} — ${m.competition}, ${fmtLong(m.date, locale)}.`, path: `/matches/${m.slug}`, image: m.media[0], locale });
}

export default async function MatchPage({ params }: Props) {
  const [{ locale, t }, m, look] = await Promise.all([getI18n(), getMatch((await params).slug), getLookups()]);
  if (!m) notFound();
  const team = look.team(m.teamId);
  const P = t.pages.match;

  return (
    <>
      <JsonLd data={eventLd(m, team.ageGroup, locale)} />
      <PageHero
        eyebrow={`${m.competition} · ${fmtLong(m.date, locale)}`}
        title={
          m.score ? (
            <>
              {team.ageGroup}{" "}
              <span className="text-accent" dir="ltr">
                {m.score.us}–{m.score.them}
              </span>{" "}
              {m.opponent}
            </>
          ) : (
            <>
              {team.ageGroup} {t.common.vs} {m.opponent}
            </>
          )
        }
        crumbs={[{ name: t.pages.matches.crumb, path: "/matches" }, { name: `${team.ageGroup} ${t.common.vs} ${m.opponentShort}`, path: `/matches/${m.slug}` }]}
      />
      <Container className="grid gap-8 pb-12 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          {m.status === "finished" ? <ResultCard match={m} team={team} showMedia={false} /> : <NextMatchCard match={m} team={team} />}
          {m.highlight && (
            <Reveal className="mt-8">
              <p className="mb-3 text-sm font-semibold">{P.highlights}</p>
              <video className="aspect-video w-full rounded-2xl bg-paper-900 object-cover" controls preload="none" playsInline poster={`/media/video/${m.highlight}-poster.webp`} aria-label={tf(P.highlightsLabel, { home: team.ageGroup, away: m.opponent })}>
                <source src={`/media/video/${m.highlight}.mp4`} type="video/mp4" />
              </video>
            </Reveal>
          )}
        </div>
        <aside className="min-w-0 lg:col-span-5">
          {m.report && (
            <Reveal>
              <p className="mb-2 text-sm font-semibold">{P.report}</p>
              <p className="leading-relaxed text-fg-dim">{m.report}</p>
            </Reveal>
          )}
          <dl className="mt-6 flex flex-col divide-y divide-fg/10 border-y border-fg/10 text-sm">
            {[[P.competition, m.competition], [P.venue, m.venue], [P.team, team.name], ...(m.playerOfTheMatch ? [[t.match.potm, m.playerOfTheMatch]] : [])].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3">
                <dt className="text-mute">{k}</dt>
                <dd className="text-end">{v}</dd>
              </div>
            ))}
          </dl>
          <Link href={`/teams/${team.slug}`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
            {tf(P.teamPage, { team: team.name })} <Icon name="arrowUpRight" size={14} />
          </Link>
        </aside>
      </Container>
      {m.media.length > 0 && (
        <Container className="pb-16 md:pb-24">
          <p className="mb-3 text-sm font-semibold">{P.photos}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {m.media.map((s, i) => (
              <MaskReveal key={s} className="aspect-[4/3] overflow-hidden rounded-xl" delay={i * 0.1}>
                <Img slug={s} sizes="33vw" className="h-full w-full" />
              </MaskReveal>
            ))}
          </div>
        </Container>
      )}
    </>
  );
}
