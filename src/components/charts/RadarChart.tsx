"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/animations/gsap";
import { cn } from "@/lib/cn";

/** Skill radar. `previous` renders as a dashed ghost so growth is visible. */
export function RadarChart({ axes, values, previous, color = "#7a1527", className, size = 320 }: { axes: string[]; values: number[]; previous?: number[]; color?: string; className?: string; size?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const c = size / 2;
  const r = size / 2 - 46;
  const angle = (i: number) => (Math.PI * 2 * i) / axes.length - Math.PI / 2;
  // rounded so server and client serialise identical SVG (avoids hydration mismatch)
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const pt = (i: number, v: number) => [r2(c + Math.cos(angle(i)) * (r * v) / 100), r2(c + Math.sin(angle(i)) * (r * v) / 100)] as const;
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(",")).join(" ");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        ref.current!.querySelector("[data-shape]"),
        { scale: 0, transformOrigin: "50% 50%", opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.4, ease: "expo", scrollTrigger: { trigger: ref.current, start: "top 85%", once: true } },
      );
    },
    { scope: ref, dependencies: [values.join(",")] },
  );

  return (
    <svg ref={ref} viewBox={`0 0 ${size} ${size}`} className={cn("w-full overflow-visible", className)} role="img" aria-label={axes.map((a, i) => `${a} ${values[i]}`).join(", ")}>
      {[25, 50, 75, 100].map((ring) => (
        <polygon key={ring} points={poly(axes.map(() => ring))} fill="none" stroke="rgba(34,11,16,0.1)" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 122);
        return (
          <g key={a}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="rgba(34,11,16,0.1)" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-mute font-mono text-[9px] uppercase tracking-[0.06em]">
              {a}
            </text>
          </g>
        );
      })}
      {previous && <polygon points={poly(previous)} fill="none" stroke="rgba(34,11,16,0.4)" strokeDasharray="3 4" />}
      <g data-shape>
        <polygon points={poly(values)} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2} strokeLinejoin="round" />
        {values.map((v, i) => {
          const [x, y] = pt(i, v);
          return <circle key={i} cx={x} cy={y} r={3} fill={color} />;
        })}
      </g>
    </svg>
  );
}
