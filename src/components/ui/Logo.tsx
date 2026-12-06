"use client";

import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

/**
 * Marine Mada crest — the club's original badge (scripts/brand-assets.mjs builds
 * the trimmed WebP sizes from the source PNG). Size it by height: `h-14`.
 */
export function Crest({ className, title = "Marine Mada Club", sizes = "72px" }: { className?: string; title?: string; /** rendered width */ sizes?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny fixed asset, srcset by density
    <img
      src="/brand/crest-192.webp"
      srcSet="/brand/crest-96.webp 96w, /brand/crest-192.webp 192w, /brand/crest-384.webp 384w"
      sizes={sizes}
      width={967}
      height={1203}
      alt={title}
      decoding="async"
      className={cn("h-10 w-auto select-none", className)}
      draggable={false}
    />
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  const t = useDict();
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Crest className="h-[4.25rem] drop-shadow-[0_6px_14px_rgba(107,20,36,0.25)] sm:h-[4.75rem]" title={t.brand.name} />
      {!compact && <span className="whitespace-nowrap text-base font-bold leading-none tracking-tight sm:text-lg">{t.brand.name}</span>}
    </span>
  );
}
