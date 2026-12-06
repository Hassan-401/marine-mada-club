"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, ScrollTrigger, prefersReducedMotion } from "./gsap";
import { cn } from "@/lib/cn";

/**
 * Desktop: the section pins and vertical scroll drives the track sideways.
 * Tablet/mobile: a native, swipeable scroll-snap row (no pinning, no hijack).
 */
export function HorizontalScroll({ children, className, trackClassName, header }: { children: ReactNode; className?: string; trackClassName?: string; header?: ReactNode }) {
  const section = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const t = track.current!;
        const distance = () => Math.max(0, t.scrollWidth - window.innerWidth);
        // RTL tracks overflow to the left, so they travel the other way
        const sign = document.documentElement.dir === "rtl" ? 1 : -1;
        const tween = gsap.to(t, {
          x: () => sign * distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => bar.current && gsap.set(bar.current, { scaleX: self.progress }),
          },
        });
        // children can hook into containerAnimation for in-track effects
        t.querySelectorAll<HTMLElement>("[data-h-parallax]").forEach((el) => {
          gsap.fromTo(el, { xPercent: -8 }, { xPercent: 8, ease: "none", scrollTrigger: { trigger: el, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
        });
        return () => ScrollTrigger.refresh();
      });
      if (prefersReducedMotion()) return () => mm.revert();
      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <div ref={section} className={cn("relative overflow-hidden lg:flex lg:h-svh lg:flex-col lg:justify-center", className)}>
      {header}
      <div
        ref={track}
        className={cn(
          "flex gap-4 overflow-x-auto overscroll-x-contain scroll-smooth px-[var(--gutter)] pb-4 scrollbar-none snap-x snap-mandatory sm:gap-6 lg:w-max lg:overflow-visible lg:snap-none lg:pb-0",
          trackClassName,
        )}
        data-lenis-prevent-wheel=""
      >
        {children}
      </div>
      <div className="mx-[var(--gutter)] mt-8 hidden h-px bg-fg/10 lg:block">
        <div ref={bar} className="h-px origin-left scale-x-0 bg-accent rtl:origin-right" />
      </div>
    </div>
  );
}
