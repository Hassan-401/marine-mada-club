"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

type Toast = { id: number; title: string; body?: string; tone: "success" | "error" | "info" };
const Ctx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const dict = useDict();
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { ...t, id }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-20 end-4 z-[95] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6" role="region" aria-live="polite" aria-label={dict.dash.notifications}>
        {items.map((t) => (
          <div key={t.id} className={cn("pointer-events-auto flex items-start gap-3 border bg-paper-850 p-4 shadow-2xl [animation:toast-in_.5s_var(--ease-out-expo)]", t.tone === "error" ? "border-absent/50" : t.tone === "success" ? "border-present/40" : "border-fg/15")}>
            <Icon name={t.tone === "error" ? "close" : t.tone === "success" ? "check" : "bell"} size={16} className={cn("mt-0.5 shrink-0", t.tone === "error" ? "text-absent" : t.tone === "success" ? "text-present" : "text-accent")} />
            <div className="min-w-0 flex-1">
              <p className="text-sm">{t.title}</p>
              {t.body && <p className="mt-0.5 text-xs text-mute">{t.body}</p>}
            </div>
            <button type="button" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))} className="text-mute hover:text-fg" aria-label={dict.dash.dismiss}>
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
