import { Container, SectionHeading } from "@/components/ui/Section";
import { LinkButton } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Reveal } from "@/components/animations/Reveal";
import { getDict } from "@/i18n/server";

/**
 * What players get in the Player Portal — described, never demonstrated with
 * a real child's numbers. Individual data stays private to each family.
 */
export async function PortalSection() {
  const t = await getDict();
  const p = t.home.portal;
  return (
    <section className="relative py-16 md:py-24" aria-labelledby="portal">
      <Container>
        <SectionHeading eyebrow={p.eyebrow} title={p.title} lead={p.lead} action={<LinkButton href="/portal/login" icon="lock" variant="outline" size="sm">{p.cta}</LinkButton>} />
        <Reveal as="ul" stagger={0.05} className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {p.features.map((f) => (
            <li key={f.title} data-reveal className="card flex h-full flex-col p-4 sm:p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/[0.08] text-accent">
                <Icon name={f.icon as IconName} size={18} />
              </span>
              <h3 className="mt-4 font-wide text-sm sm:text-base">{f.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-fg-dim sm:text-sm">{f.text}</p>
            </li>
          ))}
        </Reveal>
        <p className="mt-6 flex items-center gap-2 text-xs text-mute sm:text-sm">
          <Icon name="shield" size={14} className="shrink-0 text-accent" />
          {p.privacy}
        </p>
      </Container>
    </section>
  );
}
