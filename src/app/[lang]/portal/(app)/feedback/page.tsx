import type { Metadata } from "next";
import { getPlayerContext, childData } from "@/services/portal";
import { Empty, PageHeader } from "@/components/dashboard/ui";
import { PersonPhoto } from "@/components/ui/PersonPhoto";
import { getDict, getI18n } from "@/i18n/server";
import { fmtDate } from "@/lib/time";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.nav.feedback };
}

export default async function FeedbackPage() {
  const [{ locale, t }, { session, child }] = await Promise.all([getI18n(), getPlayerContext()]);
  const d = await childData(session, child.id);
  const F = t.portal.feedback;
  const coach = (id: string) => d.coaches.find((c) => c.id === id);

  return (
    <div className="mx-auto max-w-[900px]">
      <PageHeader eyebrow={child.firstName} title={F.title} description={F.desc} />
      {d.feedback.length === 0 ? (
        <Empty icon="message" title={F.none} />
      ) : (
        <ol className="relative flex flex-col gap-4 border-s border-fg/10 ps-6 sm:ps-10">
          {d.feedback.map((f, i) => {
            const c = coach(f.coachId);
            return (
              <li key={f.id} data-dash className="relative">
                <span className={`absolute -start-[29px] top-6 h-3 w-3 rounded-full border-2 border-paper-950 sm:-start-[45px] ${i === 0 ? "bg-accent" : "bg-paper-600"}`} />
                <article className="border border-fg/10 bg-paper-850 p-5 sm:p-7">
                  <header className="flex items-center gap-3">
                    {c && <PersonPhoto photo={c.photo} name={c.name} small sizes="44px" className="h-11 w-11 shrink-0 rounded-full" />}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">{c?.name}</p>
                      <p className="truncate text-xs font-medium text-mute">{c?.title}</p>
                    </div>
                    <time dateTime={f.date} className="text-xs font-medium text-mute">
                      {fmtDate(f.date, locale)}
                    </time>
                  </header>
                  <p className="mt-2 ps-14 text-xs font-medium text-accent">{f.context}</p>
                  <blockquote className="mt-4 font-serif text-xl italic leading-snug sm:text-2xl rtl:text-lg rtl:leading-relaxed">&ldquo;{f.body}&rdquo;</blockquote>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {f.tags.map((tag) => (
                      <li key={tag} className="bg-fg/[0.06] px-2.5 py-1 text-xs font-medium text-fg-dim">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
