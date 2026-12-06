"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";
import { cn } from "@/lib/cn";

/**
 * Pitch markings that draw themselves as a section scrolls into view.
 * Used as a section transition — the halfway line, centre circle and
 * penalty boxes are traced while the viewer moves between chapters.
 */
export function PitchLines({ className, variant = "half" }: { className?: string; variant?: "half" | "full" | "box" }) {
  const ref = useRef<SVGSVGElement>(null);
  useGSAP(
    () => {
      const svg = ref.current;
      if (!svg) return;
      const paths = svg.querySelectorAll("[data-line]");
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        paths,
        { drawSVG: "50% 50%" },
        {
          drawSVG: "0% 100%",
          ease: "none",
          stagger: 0.05,
          scrollTrigger: { trigger: svg, start: "top 95%", end: "bottom 35%", scrub: 0.8 },
        },
      );
    },
    { scope: ref },
  );

  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.2, vectorEffect: "non-scaling-stroke" as const };

  if (variant === "box") {
    return (
      <svg ref={ref} viewBox="0 0 400 200" className={cn("pointer-events-none", className)} aria-hidden>
        <path data-line d="M0 0 H400" {...stroke} />
        <path data-line d="M60 0 V120 H340 V0" {...stroke} />
        <path data-line d="M140 0 V50 H260 V0" {...stroke} />
        <path data-line d="M150 120 A60 60 0 0 0 250 120" {...stroke} />
        <circle cx="200" cy="85" r="2.5" fill="currentColor" />
      </svg>
    );
  }

  if (variant === "full") {
    return (
      <svg ref={ref} viewBox="0 0 1050 680" className={cn("pointer-events-none", className)} aria-hidden preserveAspectRatio="xMidYMid meet">
        <path data-line d="M10 10 H1040 V670 H10 Z" {...stroke} />
        <path data-line d="M525 10 V670" {...stroke} />
        <circle data-line cx="525" cy="340" r="91.5" {...stroke} />
        <path data-line d="M10 138 H175 V542 H10" {...stroke} />
        <path data-line d="M1040 138 H875 V542 H1040" {...stroke} />
        <path data-line d="M10 248 H65 V432 H10" {...stroke} />
        <path data-line d="M1040 248 H985 V432 H1040" {...stroke} />
        <path data-line d="M175 267 A91.5 91.5 0 0 1 175 413" {...stroke} />
        <path data-line d="M875 267 A91.5 91.5 0 0 0 875 413" {...stroke} />
      </svg>
    );
  }

  return (
    <svg ref={ref} viewBox="0 0 1200 240" className={cn("pointer-events-none w-full", className)} aria-hidden preserveAspectRatio="none">
      <path data-line d="M0 120 H1200" {...stroke} />
      <circle data-line cx="600" cy="120" r="92" {...stroke} />
      <circle cx="600" cy="120" r="3" fill="currentColor" />
    </svg>
  );
}
