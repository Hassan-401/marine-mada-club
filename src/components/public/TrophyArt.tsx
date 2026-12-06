import type { Trophy } from "@/types/domain";

/** Stylised gold trophy illustrations — vector, so they glow crisply. */
export function TrophyArt({ kind, className }: { kind: Trophy["kind"]; className?: string }) {
  const g = (
    <defs>
      <linearGradient id={`tg-${kind}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f7e3b5" />
        <stop offset=".45" stopColor="#d6b47c" />
        <stop offset="1" stopColor="#7d5c2c" />
      </linearGradient>
    </defs>
  );
  const fill = `url(#tg-${kind})`;
  if (kind === "cup")
    return (
      <svg viewBox="0 0 120 160" className={className} aria-hidden>
        {g}
        <path d="M30 14h60v26c0 22-12 38-30 42-18-4-30-20-30-42V14z" fill={fill} />
        <path d="M30 22H14c0 18 8 28 20 30M90 22h16c0 18-8 28-20 30" fill="none" stroke={fill} strokeWidth="6" />
        <path d="M54 82h12v26H54z" fill={fill} />
        <path d="M40 108h40l6 16H34z" fill={fill} />
        <rect x="28" y="124" width="64" height="22" fill="#2a1d0c" stroke={fill} strokeWidth="2" />
        <path d="M44 22c-2 20 4 32 14 38" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  if (kind === "medal")
    return (
      <svg viewBox="0 0 120 160" className={className} aria-hidden>
        {g}
        <path d="M34 8h18l14 52H48zM86 8H68L54 60h18z" fill="#6b1424" />
        <circle cx="60" cy="100" r="40" fill={fill} />
        <circle cx="60" cy="100" r="30" fill="none" stroke="#7d5c2c" strokeWidth="2" />
        <path d="M60 80l6 12 13 2-9.5 9 2.3 13L60 110l-11.8 6 2.3-13-9.5-9 13-2z" fill="#7d5c2c" opacity=".7" />
      </svg>
    );
  if (kind === "league")
    return (
      <svg viewBox="0 0 120 160" className={className} aria-hidden>
        {g}
        <path d="M60 8l44 12v44c0 34-20 58-44 70-24-12-44-36-44-70V20z" fill={fill} />
        <path d="M60 22l30 8v34c0 24-14 42-30 51-16-9-30-27-30-51V30z" fill="#2a1d0c" />
        <text x="60" y="80" textAnchor="middle" fill={fill} fontSize="34" style={{ fontFamily: "var(--font-archivo)", fontWeight: 900, fontStretch: "62%" }}>
          I
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden>
      {g}
      <path d="M60 10l12 26 28 4-20 20 5 28-25-14-25 14 5-28-20-20 28-4z" fill={fill} />
      <path d="M52 92h16v28H52z" fill={fill} />
      <rect x="30" y="120" width="60" height="26" fill="#2a1d0c" stroke={fill} strokeWidth="2" />
    </svg>
  );
}
