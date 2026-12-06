"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";
import { cn } from "@/lib/cn";

type Direction = "up" | "down" | "left" | "right" | "center";

const CLIP: Record<Direction, string> = {
  up: "inset(100% 0% 0% 0%)",
  down: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
  center: "inset(18% 22% 18% 22%)",
};

/**
 * Clip-path reveal for media: the frame wipes open while the inner media
 * settles from a slight zoom — the classic editorial image reveal.
 */
export function MaskReveal({ children, className, direction = "up", delay = 0, start = "top 82%", scrub = false }: { children: ReactNode; className?: string; direction?: Direction; delay?: number; start?: string; scrub?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const inner = el.firstElementChild as HTMLElement | null;
      if (prefersReducedMotion()) {
        gsap.set(el, { opacity: 1 });
        return;
      }
      const tl = gsap.timeline({
        scrollTrigger: scrub ? { trigger: el, start: "top bottom", end: "center center", scrub: 0.6 } : { trigger: el, start, once: true },
        delay,
      });
      tl.fromTo(el, { clipPath: CLIP[direction], opacity: 1 }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "cinema" });
      if (inner) tl.fromTo(inner, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: "expo" }, 0);
    },
    { scope: ref },
  );
  return (
    <div ref={ref} data-reveal="" className={cn("overflow-hidden", className)}>
      {children}
    </div>
  );
}
