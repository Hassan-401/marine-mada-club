"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Muted ambient video that only loads & plays while on screen
 * (IntersectionObserver), with a poster for instant paint.
 */
export function LazyVideo({ name, className, preview = true, rounded, label }: { name: string; className?: string; preview?: boolean; rounded?: boolean; label?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!src) setSrc(`/media/video/${name}${preview ? "-preview" : ""}.mp4`);
          if (!reduced) v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: "200px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [name, preview, src]);

  return (
    <video
      ref={ref}
      className={cn("h-full w-full object-cover", rounded && "rounded", className)}
      poster={`/media/video/${name}-poster.webp`}
      src={src ?? undefined}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
