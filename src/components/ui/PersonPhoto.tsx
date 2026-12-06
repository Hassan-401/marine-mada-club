import { Img, imgMeta } from "@/components/ui/Img";
import { Crest } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

/**
 * A staff member's portrait — or, until a real photo is added, a calm monogram
 * on the club's maroon with the crest. Never a stand-in photo of someone else.
 * `avatar` is the profile photo of the person's account and wins over `photo`.
 */
export function PersonPhoto({ photo, avatar, name, className, sizes = "240px", position = "center 25%", imgClassName, small }: { photo?: string; avatar?: string; name: string; className?: string; sizes?: string; position?: string; imgClassName?: string; small?: boolean }) {
  if (avatar) {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatar} alt={name} loading="lazy" className={cn("h-full w-full object-cover", imgClassName)} style={{ objectPosition: position }} />
      </div>
    );
  }
  if (photo && imgMeta(photo)) return <Img slug={photo} alt={name} sizes={sizes} className={className} imgClassName={imgClassName} position={position} />;
  const initials = name
    .replace(/^(كابتن|د\.|دكتورة|أستاذ|استاذ|أ\.|Coach|Dr\.?)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.replace(/^ال(?=..)/, "")[0])
    .join(" ");
  return (
    <div className={cn("relative grid place-items-center overflow-hidden", className)} style={{ background: "radial-gradient(120% 90% at 50% 10%, #8a1d31 0%, #4a0d18 75%)" }} role="img" aria-label={name}>
      <Crest className="absolute -bottom-[12%] -end-[14%] h-[70%] opacity-[0.12]" />
      <span className={cn("relative font-display text-snow/90", small ? "text-sm" : "text-5xl")}>{initials}</span>
    </div>
  );
}
