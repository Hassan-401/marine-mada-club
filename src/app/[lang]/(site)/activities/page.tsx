import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { Container } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { Crest } from "@/components/ui/Logo";
import { Reveal } from "@/components/animations/Reveal";
import { BookActivityButton } from "@/components/public/BookActivityButton";
import { getActivities } from "@/services/public";
import { getI18n } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return pageMeta({ title: t.pages.activities.metaTitle, description: t.pages.activities.lead, path: "/activities", locale });
}

/** Other sports at the club (swimming, boxing, …): the owner manages them; members book from here. */
export default async function ActivitiesPage() {
  const [{ t }, activities] = await Promise.all([getI18n(), getActivities()]);
  const A = t.pages.activities;
  return (
    <>
      <PageHero eyebrow={A.eyebrow} title={A.title} lead={A.lead} crumbs={[{ name: A.crumb, path: "/activities" }]} />
      <Container className="pb-16 md:pb-24">
        {activities.length === 0 ? (
          <p className="text-fg-dim">{A.empty}</p>
        ) : (
          <Reveal as="ul" stagger={0.05} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {activities.map((a) => (
              <li key={a.id} data-reveal>
                <article className="card flex h-full flex-col">
                  <div className="aspect-[4/3] overflow-hidden bg-maroon">
                    {a.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.image} alt={a.name} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center">
                        <Crest className="h-1/2 opacity-30" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="font-display text-base leading-snug sm:text-lg">{a.name}</h2>
                    <p className="mt-2 flex items-start gap-1.5 whitespace-pre-line text-xs leading-relaxed text-fg-dim sm:text-sm">
                      <Icon name="clock" size={13} className="mt-0.5 shrink-0 text-accent" />
                      {a.schedule}
                    </p>
                    <div className="mt-auto pt-4">
                      <BookActivityButton activityId={a.id} booking={a.booking} />
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </Reveal>
        )}
      </Container>
    </>
  );
}
