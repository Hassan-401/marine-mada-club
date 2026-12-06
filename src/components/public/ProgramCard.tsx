import Link from "@/i18n/Link";
import type { Program } from "@/types/domain";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { getDict } from "@/i18n/server";

/** Program card: photo on top, all copy below it. Equal height in any grid. */
export async function ProgramCard({ program: p, className }: { program: Program; className?: string }) {
  const t = await getDict();
  return (
    <article className={cn("card group relative flex h-full flex-col transition-shadow duration-300 hover:shadow-lg", className)}>
      <div className="aspect-[4/3] overflow-hidden">
        <Img slug={p.image} alt={p.name} sizes="(min-width:1024px) 300px, 50vw" className="h-full w-full" imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-xs font-semibold text-accent">{p.category ? `${p.category} · ${p.ages}` : p.ages}</p>
        <h3 className="mt-1 font-display text-base sm:text-lg">
          <Link href={`/programs/${p.slug}`} className="after:absolute after:inset-0">
            {p.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 hidden text-sm leading-relaxed text-fg-dim sm:block">{p.summary}</p>
        {(p.sessionsPerWeek > 0 || p.sessionMinutes > 0) && (
          <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-mute">
            {p.sessionsPerWeek > 0 && (
              <span className="inline-flex items-center gap-1">
                <Icon name="calendar" size={12} className="text-accent" />
                {tf(t.common.perWeekShort, { n: p.sessionsPerWeek })}
              </span>
            )}
            {p.sessionMinutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Icon name="clock" size={12} className="text-accent" />
                {tf(t.common.minutes, { n: p.sessionMinutes })}
              </span>
            )}
          </p>
        )}
        <p className={cn("flex items-center gap-1 pt-3 text-xs font-semibold text-accent", !(p.sessionsPerWeek > 0 || p.sessionMinutes > 0) && "mt-auto")}>
          {t.common.readMore}
          <Icon name="arrow" size={12} />
        </p>
      </div>
    </article>
  );
}
