"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/animations/gsap";

/** Circular meter (attendance rate, goal progress). */
export function Ring({ value, size = 120, stroke = 8, color = "var(--color-accent)", label, sub }: { value: number; size?: number; stroke?: number; color?: string; label?: string; sub?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const r = (size - stroke) / 2;
  const circ = Math.round(2 * Math.PI * r * 100) / 100;
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(ref.current!.querySelector("[data-arc]"), { strokeDashoffset: circ }, { strokeDashoffset: circ * (1 - value / 100), duration: 1.8, ease: "expo", scrollTrigger: { trigger: ref.current, start: "top 92%", once: true } });
    },
    { scope: ref, dependencies: [value] },
  );
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg ref={ref} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={`${label ?? ""} ${value}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(34,11,16,0.09)" strokeWidth={stroke} />
        <circle data-arc cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={Math.round(circ * (1 - value / 100) * 100) / 100} strokeLinecap="butt" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display text-[length:calc(var(--s)*0.3)] leading-none" style={{ ["--s" as string]: `${size}px` }}>
            {value}
            <span className="text-[0.5em] text-mute">%</span>
          </p>
          {sub && <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-mute">{sub}</p>}
        </div>
      </div>
    </div>
  );
}
