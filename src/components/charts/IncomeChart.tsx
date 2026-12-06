"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/** Income (teal) vs expenses (maroon) — validated pair on the light paper surface. */
export const FINANCE_COLOR = { income: "#0f8a76", expenses: "#9a1d33" } as const;

type Point = { month: string; income: number; expenses: number };

/**
 * Grouped monthly bars: income and expenses side by side, one shared y-axis,
 * hover/focus a month for exact values. Time runs left → right in both languages.
 */
export function IncomeChart({
  data,
  labels,
  monthLabel,
  money,
  active,
}: {
  data: Point[];
  labels: { income: string; expenses: string; net: string };
  monthLabel: (m: string) => string;
  money: (n: number) => string;
  active?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = 240;
  const pad = { l: 44, r: 8, t: 12, b: 26 };
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expenses]));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const band = (W - pad.l - pad.r) / data.length;
  const bw = Math.min(16, (band - 10) / 2);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const h = hover !== null ? data[hover] : null;

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-fg-dim" aria-hidden>
        {(["income", "expenses"] as const).map((k) => (
          <li key={k} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: FINANCE_COLOR[k] }} />
            {labels[k]}
          </li>
        ))}
      </ul>
      <div className="relative" dir="ltr" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${labels.income} / ${labels.expenses}`}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="currentColor" className="text-fg/[0.08]" />
              <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" className="fill-mute font-mono text-[10px]">
                {v >= 1000 ? `${Math.round(v / 1000)}k` : v}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = pad.l + band * i + band / 2;
            return (
              <g key={d.month}>
                {hover === i && <rect x={cx - band / 2 + 2} y={pad.t} width={band - 4} height={H - pad.t - pad.b} className="fill-fg/[0.04]" />}
                {(["income", "expenses"] as const).map((k, j) => {
                  const v = d[k];
                  const x = j === 0 ? cx - bw - 1 : cx + 1;
                  const hgt = Math.max(0, y(0) - y(v));
                  return v > 0 ? <path key={k} d={roundTop(x, y(v), bw, hgt, Math.min(4, hgt))} fill={FINANCE_COLOR[k]} /> : null;
                })}
                <text x={cx} y={H - 8} textAnchor="middle" className={cn("text-[10px]", d.month === active ? "fill-fg font-semibold" : "fill-mute")}>
                  {monthLabel(d.month)}
                </text>
                {/* hit target bigger than the bars */}
                <rect x={cx - band / 2} y={0} width={band} height={H} fill="transparent" tabIndex={0} aria-label={`${monthLabel(d.month)}: ${labels.income} ${money(d.income)}, ${labels.expenses} ${money(d.expenses)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} className="outline-none" />
              </g>
            );
          })}
          <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="currentColor" className="text-fg/25" />
        </svg>
        {h && hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-40 border border-fg/10 bg-paper-950 px-3 py-2 text-xs shadow-xl"
            style={{ left: `${((pad.l + band * hover + band / 2) / W) * 100}%`, transform: `translateX(${hover > data.length / 2 ? "-105%" : "5%"})` }}
          >
            <p className="mb-1 font-medium text-fg">{monthLabel(h.month)}</p>
            {(["income", "expenses"] as const).map((k) => (
              <p key={k} className="flex items-center justify-between gap-4 text-fg-dim">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: FINANCE_COLOR[k] }} />
                  {labels[k]}
                </span>
                <span className="font-mono text-fg">{money(h[k])}</span>
              </p>
            ))}
            <p className="mt-1 flex justify-between gap-4 border-t border-fg/10 pt-1 text-fg-dim">
              {labels.net} <span className={cn("font-mono", h.income - h.expenses >= 0 ? "text-present" : "text-absent")}>{money(h.income - h.expenses)}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function niceStep(raw: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

/** Bar with rounded data-end (top) and a square base on the baseline. */
function roundTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
