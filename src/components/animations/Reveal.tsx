"use client";

import { useRef, type ElementType, type ReactNode, type ComponentPropsWithoutRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";

type Variant = "up" | "fade" | "scale" | "left" | "right" | "clip";

const FROM: Record<Variant, gsap.TweenVars> = {
  up: { y: 48, opacity: 0 },
  fade: { opacity: 0 },
  scale: { scale: 0.92, opacity: 0 },
  left: { x: -60, opacity: 0 },
  right: { x: 60, opacity: 0 },
  clip: { clipPath: "inset(100% 0% 0% 0%)", opacity: 1 },
};

type Props<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  variant?: Variant;
  /** Stagger direct children marked with [data-reveal] instead of the wrapper */
  stagger?: number;
  delay?: number;
  start?: string;
  once?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "children">;

/**
 * Scroll-triggered entrance. With `stagger`, every descendant carrying
 * `data-reveal` animates in sequence; otherwise the wrapper itself animates.
 */
export function Reveal<T extends ElementType = "div">({ as, children, variant = "up", stagger, delay = 0, start = "top 85%", once = true, ...rest }: Props<T>) {
  const Tag = (as ?? "div") as ElementType;
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const targets = stagger ? el.querySelectorAll<HTMLElement>("[data-reveal]") : [el];
      if (prefersReducedMotion()) {
        gsap.set(targets, { opacity: 1, clearProps: "transform,clipPath" });
        return;
      }
      // "left"/"right" mean start/end of the reading direction
      const from = { ...FROM[variant] };
      if (typeof from.x === "number" && document.documentElement.dir === "rtl") from.x = -from.x;
      gsap.fromTo(
        targets,
        from,
        {
          y: 0,
          x: 0,
          scale: 1,
          opacity: 1,
          clipPath: variant === "clip" ? "inset(0% 0% 0% 0%)" : undefined,
          duration: variant === "clip" ? 1.3 : 1.1,
          delay,
          stagger: stagger ?? 0,
          ease: variant === "clip" ? "cinema" : "expo",
          scrollTrigger: { trigger: el, start, toggleActions: once ? "play none none none" : "play none none reverse" },
        },
      );
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} data-reveal={stagger ? undefined : ""} {...rest}>
      {children}
    </Tag>
  );
}
