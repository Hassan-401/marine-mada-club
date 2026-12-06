"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";

/** Number that counts up the first time it enters the viewport. */
export function Counter({ value, suffix = "", prefix = "", duration = 2, decimals = 0, className, start = "top 90%" }: { value: number; suffix?: string; prefix?: string; duration?: number; decimals?: number; className?: string; start?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const format = (n: number) => `${prefix}${n.toFixed(decimals)}${suffix}`;
      if (prefersReducedMotion()) {
        el.textContent = format(value);
        return;
      }
      const obj = { n: 0 };
      el.textContent = format(0);
      gsap.to(obj, {
        n: value,
        duration,
        ease: "power3.out",
        onUpdate: () => (el.textContent = format(obj.n)),
        scrollTrigger: { trigger: el, start, once: true },
      });
    },
    { scope: ref, dependencies: [value] },
  );
  return (
    <span ref={ref} className={className} aria-label={`${prefix}${value}${suffix}`}>
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
