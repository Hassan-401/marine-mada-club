"use client";

import { useEffect, useState } from "react";
import { now } from "@/lib/time";
import { useDict } from "@/i18n/client";

/** Live countdown to kick-off (uses the app clock so demo data stays coherent). */
export function Countdown({ to, className }: { to: string; className?: string }) {
  const tt = useDict().time;
  const target = new Date(to).getTime();
  const [offset] = useState(() => now().getTime() - Date.now());
  const [t, setT] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setT(Math.max(0, target - (Date.now() + offset)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target, offset]);

  const parts = t === null ? null : [Math.floor(t / 86400000), Math.floor((t / 3600000) % 24), Math.floor((t / 60000) % 60), Math.floor((t / 1000) % 60)];
  const labels = [tt.days, tt.hrs, tt.mins, tt.secs];
  return (
    <div className={className} role="timer" aria-label={tt.untilKickoff}>
      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-xl bg-fg/10">
        {labels.map((l, i) => (
          <div key={l} className="bg-paper-900 px-2 py-3 text-center sm:px-4">
            <p className="font-display text-2xl tabular sm:text-3xl">{parts ? String(parts[i]).padStart(2, "0") : "––"}</p>
            <p className="mt-1 text-xs text-mute">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
