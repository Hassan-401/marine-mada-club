"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/animations/gsap";
import { cn } from "@/lib/cn";

/** Animated horizontal meter; fills and counts up when scrolled into view. */
export function ProgressBar({
  label,
  value,
  max = 100,
  color = "var(--color-accent)",
  suffix = "%",
  className,
  size = "md",
  delta,
  showValue = true,
}: {
  label?: string;
  value: number;
  max?: number;
  color?: string;
  suffix?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  delta?: number;
  showValue?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pct = Math.max(0, Math.min(100, (value / max) * 100));

  useGSAP(
    () => {
      const el = ref.current!;
      const fill = el.querySelector<HTMLElement>("[data-fill]");
      const num = el.querySelector<HTMLElement>("[data-num]");
      if (prefersReducedMotion()) return;
      const obj = { v: 0 };
      gsap.fromTo(fill, { scaleX: 0 }, { scaleX: pct / 100, duration: 1.6, ease: "expo", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
      if (num)
        gsap.to(obj, {
          v: value,
          duration: 1.6,
          ease: "expo",
          onUpdate: () => (num.textContent = String(Math.round(obj.v))),
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        });
    },
    { scope: ref, dependencies: [value] },
  );

  const h = size === "sm" ? "h-1" : size === "lg" ? "h-2.5" : "h-1.5";

  return (
    <div ref={ref} className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-2 flex items-baseline justify-between gap-4">
          {label && <span className="text-sm text-fg-dim">{label}</span>}
          {showValue && (
            <span className="flex items-baseline gap-2 font-mono text-sm tabular">
              {delta !== undefined && delta !== 0 && <span className={delta > 0 ? "text-present" : "text-absent"}>{delta > 0 ? `+${delta}` : delta}</span>}
              <span>
                <span data-num>{value}</span>
                <span className="text-mute">{suffix}</span>
              </span>
            </span>
          )}
        </div>
      )}
      <div
        className={cn("relative w-full overflow-hidden bg-fg/[0.07]", h)}
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div data-fill className="absolute inset-y-0 start-0 w-full origin-left rtl:origin-right" style={{ background: color, transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}
