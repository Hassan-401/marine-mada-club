"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";

/** Scrubbed vertical drift. `speed` is the % of element height travelled. */
export function Parallax({ children, speed = 12, className, scale = false }: { children: ReactNode; speed?: number; className?: string; scale?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      gsap.fromTo(
        ref.current,
        { yPercent: -speed / 2, scale: scale ? 1.12 : 1 },
        {
          yPercent: speed / 2,
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: ref.current.parentElement, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}
