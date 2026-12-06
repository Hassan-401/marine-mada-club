"use client";

import { useRef } from "react";
import type { MediaItem } from "@/types/domain";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";

/**
 * Gallery tile. Videos show a poster and start a muted preview on hover
 * (desktop) — the preview file is only fetched on first hover.
 */
export function MediaCard({ item, onOpen, className, sizes = "(min-width:1024px) 30vw, 80vw", lockBadge }: { item: MediaItem; onOpen: () => void; className?: string; sizes?: string; lockBadge?: boolean }) {
  const t = useDict();
  const vid = useRef<HTMLVideoElement>(null);
  const isVideo = item.type === "video";

  const enter = () => {
    const v = vid.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!v.src) v.src = item.url ?? `/media/video/${item.src}-preview.mp4`;
    v.play().catch(() => {});
  };
  const leave = () => vid.current?.pause();

  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerEnter={isVideo && !item.url ? enter : undefined}
      onPointerLeave={isVideo && !item.url ? leave : undefined}
      onFocus={isVideo && !item.url ? enter : undefined}
      onBlur={isVideo && !item.url ? leave : undefined}
     
      className={cn("group relative block w-full overflow-hidden rounded-xl bg-paper-800 text-start", className)}
      aria-label={tf(isVideo ? t.media.playVideo : t.media.openPhoto, { title: item.title })}
    >
      <div className="absolute inset-0 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]">
        {item.url ? (
          isVideo ? (
            <video src={`${item.url}#t=0.5`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" aria-hidden />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded file served by /api/media
            <img src={item.url} alt={item.title} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          )
        ) : isVideo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/media/video/${item.src}-poster.webp`} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <video ref={vid} muted loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden />
          </>
        ) : (
          <Img slug={item.src} alt={item.title} sizes={sizes} className="absolute inset-0 h-full w-full" />
        )}
      </div>
      {lockBadge && (
        <span className="absolute start-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full bg-maroon/90 text-white" title={t.common.private}>
          <Icon name="lock" size={12} />
        </span>
      )}
      {isVideo && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition-transform duration-300 group-hover:scale-110">
            <Icon name="play" size={16} />
          </span>
        </span>
      )}
    </button>
  );
}
