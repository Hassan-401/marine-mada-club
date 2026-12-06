import { site } from "@/lib/site";
import { tf } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { clubLocation } from "@/services/settings";
import { LinkButton } from "@/components/ui/Button";
import { Reveal } from "@/components/animations/Reveal";

/**
 * Map + address + quick contact. The location comes from Admin → Site settings;
 * nothing is rendered until the club has entered it (no guessed addresses).
 * The map iframe is lazy & privacy-light (no API key).
 */
export async function LocationBlock() {
  const { locale, t } = await getI18n();
  const loc = await clubLocation(locale);
  if (!loc) return null;
  const L = t.location;
  const q = encodeURIComponent(loc.query);
  return (
    <div className="card grid lg:grid-cols-[1.2fr_1fr]">
      <div className="relative min-h-[260px] bg-paper-900 lg:min-h-[380px]">
        <iframe
          title={tf(L.mapTitle, { name: t.brand.fullName })}
          src={`https://www.google.com/maps?q=${q}&z=16&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="absolute inset-0 h-full w-full"
        />
      </div>
      <div className="flex flex-col justify-center gap-6 p-5 sm:p-8">
        <Reveal>
          <p className="eyebrow">{L.label}</p>
          {loc.address && <p className="mt-2 font-display text-xl leading-snug">{loc.address}</p>}
          <p className="mt-1 text-sm text-fg-dim">
            {t.brand.city} · {t.brand.country}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <LinkButton href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} size="sm" icon="arrowUpRight">
              {L.directionsBtn}
            </LinkButton>
            <LinkButton href={site.contact.phoneHref} variant="outline" size="sm" icon="phone">
              {L.call}
            </LinkButton>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

/** Whether the location section should render at all. */
export async function hasClubLocation(locale: "ar" | "en") {
  return !!(await clubLocation(locale));
}
