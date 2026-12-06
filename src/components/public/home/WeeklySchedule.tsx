import type { Team, TrainingSession } from "@/types/domain";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/animations/Reveal";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { fmt, fmtTime } from "@/lib/time";

/** A team's training week — the public schedule teaser (no attendance or player data). */
export async function WeeklySchedule({ team, week }: { team: Team; week: TrainingSession[] }) {
  const { locale, t } = await getI18n();
  const s = t.home.schedule;
  return (
    <section className="relative bg-paper-900 py-16 md:py-24" aria-labelledby="schedule">
      <Container>
        <SectionHeading eyebrow={s.eyebrow} title={s.title} lead={tf(s.lead, { team: team.name })} />
        <Reveal as="ul" stagger={0.06} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {week.map((w) => (
            <li key={w.id} data-reveal className="card flex h-full flex-col p-4 sm:p-5">
              <p className="text-xs font-semibold text-accent">{fmt(w.date, { weekday: "long" }, locale)}</p>
              <p className="mt-1 font-wide text-sm sm:text-base">{t.enums.sessionType[w.type]}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-dim sm:text-sm">{w.focus}</p>
              <div className="mt-auto flex flex-col gap-1 pt-3 text-xs text-mute">
                <span className="flex items-center gap-1.5">
                  <Icon name="clock" size={12} className="text-accent" />
                  {fmtTime(w.start, locale)} – {fmtTime(w.end, locale)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Icon name="pin" size={12} className="text-accent" />
                  {w.location}
                </span>
              </div>
              <div className="mt-3">
                <AddToCalendar
                  compact
                  recurring
                  item={{ title: `${team.ageGroup} — ${tf(t.common.training, { type: t.enums.sessionType[w.type] })}`, start: `${w.date}T${w.start}:00`, end: `${w.date}T${w.end}:00`, location: w.location, details: w.focus, uid: w.id }}
                />
              </div>
            </li>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
