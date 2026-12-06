import Link from "@/i18n/Link";
import type { Coach } from "@/types/domain";
import { PersonPhoto } from "@/components/ui/PersonPhoto";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { getDict } from "@/i18n/server";

/** Coach card: natural-colour portrait, name and role below it. */
export async function CoachCard({ coach, teams, className }: { coach: Coach; teams: string[]; className?: string }) {
  const t = await getDict();
  return (
    <article className={cn("card group relative flex h-full flex-col transition-shadow duration-300 hover:shadow-lg", className)}>
      <div className="aspect-[4/5] overflow-hidden bg-paper-800">
        <PersonPhoto
          photo={coach.photo}
          avatar={coach.avatar}
          name={coach.name}
          sizes="(min-width:1024px) 240px, 50vw"
          className="h-full w-full"
          imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
          position="center 25%"
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base sm:text-lg">
          <Link href={`/coaches#${coach.slug}`} className="after:absolute after:inset-0">
            {coach.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs font-medium text-accent sm:text-sm">{coach.title}</p>
        <p className="mt-auto pt-3 text-xs text-mute" dir="auto">
          {[coach.yearsExperience > 0 ? tf(t.common.yearsShort, { n: coach.yearsExperience }) : "", teams.length > 2 ? t.pages.coaches.allGroups : teams.join("، ")].filter(Boolean).join(" · ")}
        </p>
      </div>
    </article>
  );
}
