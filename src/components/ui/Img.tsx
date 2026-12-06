import manifest from "@/data/media-manifest.json";
import { cn } from "@/lib/cn";

type Entry = { alt: string; width: number; height: number; widths: number[]; blur: string; color: string };
const MEDIA = manifest as Record<string, Entry>;

export type ImgSlug = keyof typeof manifest;

export function imgMeta(slug: string) {
  return MEDIA[slug];
}

export function imgSrc(slug: string, width = 960, ext: "webp" | "avif" = "webp") {
  const m = MEDIA[slug];
  if (!m) return "";
  const w = m.widths.find((x) => x >= width) ?? m.widths.at(-1);
  return `/media/img/${slug}-${w}.${ext}`;
}

/**
 * Art-directed responsive image: AVIF → WebP with srcset, intrinsic size
 * (no CLS), blurred placeholder background, native lazy loading.
 */
export function Img({
  slug,
  alt,
  sizes = "100vw",
  className,
  imgClassName,
  priority = false,
  fit = "cover",
  position,
  placeholder = true,
}: {
  slug: string;
  alt?: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  position?: string;
  placeholder?: boolean;
}) {
  const m = MEDIA[slug];
  if (!m) return <div className={cn("bg-paper-800", className)} />;
  const set = (ext: string) => m.widths.map((w) => `/media/img/${slug}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture className={cn("block overflow-hidden", className)} style={placeholder ? { backgroundColor: m.color, backgroundImage: `url(${m.blur})`, backgroundSize: "cover" } : undefined}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={imgSrc(slug, 960)}
        alt={alt ?? m.alt}
        width={m.width}
        height={m.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain", imgClassName)}
        style={position ? { objectPosition: position } : undefined}
      />
    </picture>
  );
}
