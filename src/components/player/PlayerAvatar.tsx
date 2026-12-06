import { cn } from "@/lib/cn";

/**
 * Privacy-first player visual: jersey + number + initials instead of a child's
 * photo. A real photo (private R2 object) can be swapped in when a parent opts in.
 */
export function PlayerAvatar({ first, last, number, color = "#6d1220", className, size = "md", photo }: { first: string; last: string; number: number; color?: string; className?: string; size?: "sm" | "md" | "lg"; photo?: string }) {
  const initials = `${first[0]}${last[0]}`;
  // the profile photo the player (or the club owner) added
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" className={cn("shrink-0 object-cover", size === "sm" && "h-10 w-10", className)} />;
  }
  if (size === "sm") {
    return (
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center font-display text-lg", className)} style={{ background: color }} aria-hidden>
        {initials}
      </span>
    );
  }
  return (
    <div className={cn("relative grid place-items-center overflow-hidden", className)} style={{ background: `radial-gradient(120% 90% at 50% 10%, ${color} 0%, #1a0a0e 70%)` }} aria-hidden>
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full opacity-[0.12]">
        <path d="M0 140 H200 M100 0 V200" stroke="#fff" />
        <circle cx="100" cy="140" r="36" stroke="#fff" fill="none" />
      </svg>
      {/* shirt */}
      <svg viewBox="0 0 200 200" className="relative h-[78%] w-[78%] drop-shadow-[0_20px_30px_rgba(0,0,0,0.45)]">
        <path d="M62 30 L82 22 Q100 34 118 22 L138 30 L176 56 L160 86 L142 78 L142 176 L58 176 L58 78 L40 86 L24 56 Z" fill="#f3efe7" />
        <path d="M82 22 Q100 34 118 22 L112 20 Q100 28 88 20 Z" fill="#6d1220" />
        <path d="M58 78 L58 176 L70 176 L70 74 Z M142 78 L142 176 L130 176 L130 74 Z" fill="#6d1220" opacity=".9" />
        <text x="100" y="128" textAnchor="middle" className="font-display" fontSize="62" fill="#6d1220" style={{ fontStretch: "62%", fontWeight: 850 }}>
          {number}
        </text>
        <text x="100" y="66" textAnchor="middle" fontSize="11" letterSpacing="3" fill="#6d1220" fontFamily="var(--font-jetbrains)">
          {last.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}
