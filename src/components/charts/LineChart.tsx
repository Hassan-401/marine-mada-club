"use client";

import { useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/animations/gsap";
import { cn } from "@/lib/cn";

export type Series = { id: string; label: string; color: string; points: { label: string; value: number }[] };

/**
 * Lightweight responsive SVG line chart (no chart library — ~3kb).
 * Lines draw in on scroll; hover/focus a column to read every series.
 */
export function LineChart({ series, min = 40, max = 100, height = 280, className, yTicks = [50, 60, 70, 80, 90, 100] }: { series: Series[]; min?: number; max?: number; height?: number; className?: string; yTicks?: number[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const W = 640;
  const H = height;
  const pad = { l: 34, r: 14, t: 16, b: 30 };
  const labels = series[0]?.points.map((p) => p.label) ?? [];
  const n = labels.length;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const x = (i: number) => r2(pad.l + (n <= 1 ? 0 : (i * (W - pad.l - pad.r)) / (n - 1)));
  const y = (v: number) => r2(pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b));

  const paths = useMemo(
    () =>
      series.map((s) => {
        const pts = s.points.map((p, i) => [x(i), y(p.value)] as const);
        // smooth cubic path
        let d = `M${pts[0][0]},${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1];
          const [x1, y1] = pts[i];
          const cx = (x0 + x1) / 2;
          d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
        }
        return { ...s, d, pts };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, min, max, height],
  );

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const lines = ref.current!.querySelectorAll("[data-line]");
      const dots = ref.current!.querySelectorAll("[data-dot]");
      const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 85%", once: true } });
      tl.fromTo(lines, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.8, ease: "expo", stagger: 0.12 });
      tl.fromTo(dots, { scale: 0, transformOrigin: "center" }, { scale: 1, duration: 0.5, stagger: 0.01, ease: "back.out(2)" }, 0.8);
    },
    { scope: ref, dependencies: [series] },
  );

  return (
    <div ref={ref} className={cn("relative w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={`Line chart: ${series.map((s) => `${s.label} from ${s.points[0]?.value} to ${s.points.at(-1)?.value}`).join("; ")}`}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(34,11,16,0.09)" />
            <text x={pad.l - 10} y={y(t) + 4} textAnchor="end" className="fill-faint font-mono text-[10px]">
              {t}
            </text>
          </g>
        ))}
        {labels.map((l, i) => (
          <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" className={cn("font-mono text-[10px] uppercase", active === i ? "fill-fg" : "fill-faint")}>
            {l}
          </text>
        ))}
        {active !== null && <line x1={x(active)} x2={x(active)} y1={pad.t} y2={H - pad.b} stroke="rgba(34,11,16,0.3)" strokeDasharray="3 4" />}
        {paths.map((s) => (
          <g key={s.id}>
            <path data-line d={s.d} fill="none" stroke={s.color} strokeWidth={2.25} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {s.pts.map(([px, py], i) => (
              <circle key={i} data-dot cx={px} cy={py} r={active === i ? 4.5 : i === s.pts.length - 1 ? 3.5 : 2} fill={i === s.pts.length - 1 || active === i ? s.color : "#fbfbfb"} stroke={s.color} strokeWidth={1.5} />
            ))}
          </g>
        ))}
        {labels.map((l, i) => (
          <rect
            key={"hit" + i}
            x={x(i) - (W - pad.l - pad.r) / Math.max(1, n - 1) / 2}
            y={0}
            width={(W - pad.l - pad.r) / Math.max(1, n - 1)}
            height={H}
            fill="transparent"
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
          />
        ))}
      </svg>
      {active !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 border border-fg/10 bg-paper-900/95 px-3 py-2 backdrop-blur"
          style={{ left: `${(x(active) / W) * 100}%` }}
        >
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-mute">{labels[active]}</p>
          {series.map((s) => (
            <p key={s.id} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                {s.label}
              </span>
              <span className="font-mono tabular">{s.points[active]?.value}</span>
            </p>
          ))}
        </div>
      )}
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {series.map((s) => (
          <li key={s.id} className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-fg-dim">
            <span className="h-0.5 w-4" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
