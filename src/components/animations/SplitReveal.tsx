"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, SplitText, useGSAP, prefersReducedMotion } from "./gsap";

type Props = {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  /** "lines" slide up from a mask; "chars" cascade; "words" for long copy */
  by?: "lines" | "words" | "chars";
  delay?: number;
  stagger?: number;
  /** Animate immediately on mount instead of on scroll */
  immediate?: boolean;
  start?: string;
  id?: string;
};

/**
 * Masked text reveal using GSAP SplitText. Text stays as real text in the
 * DOM (aria-label preserved by SplitText) so it's accessible and indexable.
 */
export function SplitReveal({ as: Tag = "div", children, className, by = "lines", delay = 0, stagger, immediate = false, start = "top 85%", id }: Props) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (prefersReducedMotion()) {
        gsap.set(el, { opacity: 1 });
        return;
      }
      let split: SplitText | undefined;
      // Splitting Arabic into characters breaks letter joining — use words instead.
      const mode = by === "chars" && document.documentElement.dir === "rtl" ? "words" : by;
      document.fonts.ready.then(() => {
        if (!ref.current) return;
        split = SplitText.create(el, {
          type: mode === "chars" ? "lines,chars" : mode === "words" ? "lines,words" : "lines",
          linesClass: "split-line",
          mask: "lines",
          autoSplit: true,
          onSplit(self) {
            gsap.set(el, { opacity: 1 });
            const targets = mode === "chars" ? self.chars : mode === "words" ? self.words : self.lines;
            return gsap.from(targets, {
              yPercent: 110,
              rotate: mode === "lines" ? 2 : 0,
              duration: mode === "chars" ? 1 : 1.2,
              ease: "expo",
              delay,
              stagger: stagger ?? (mode === "chars" ? 0.025 : mode === "words" ? 0.04 : 0.09),
              scrollTrigger: immediate ? undefined : { trigger: el, start, once: true },
            });
          },
        });
      });
      return () => split?.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className} data-reveal="" id={id}>
      {children}
    </Tag>
  );
}
