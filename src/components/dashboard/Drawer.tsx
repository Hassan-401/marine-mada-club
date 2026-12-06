"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/components/animations/gsap";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

/** Right-side panel (full screen on phones) for create / edit forms. */
export function Drawer({ open, onClose, title, subtitle, children, footer, wide }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const t = useDict();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const el = ref.current!;
    gsap.fromTo(el.querySelector("[data-panel]"), { xPercent: document.documentElement.dir === "rtl" ? -100 : 100 }, { xPercent: 0, duration: 0.55, ease: "expo" });
    gsap.fromTo(el.querySelector("[data-scrim]"), { opacity: 0 }, { opacity: 1, duration: 0.3 });
    setTimeout(() => el.querySelector<HTMLElement>("input, select, textarea, button")?.focus(), 50);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div ref={ref} className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent="">
      <div data-scrim className="absolute inset-0 bg-paper-950/70 backdrop-blur-sm" onClick={onClose} />
      <div data-panel className={cn("absolute inset-y-0 end-0 flex w-full flex-col border-s border-fg/10 bg-paper-900", wide ? "sm:max-w-3xl" : "sm:max-w-xl")}>
        <header className="flex items-start justify-between gap-4 border-b border-fg/10 px-5 py-4 sm:px-7">
          <div>
            <h2 className="font-display text-3xl rtl:text-2xl">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-mute">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center border border-fg/15 hover:border-fg" aria-label={t.dash.close}>
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
        {footer && <footer className="flex items-center justify-end gap-2 border-t border-fg/10 px-5 py-4 sm:px-7">{footer}</footer>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onCancel }: { open: boolean; title: string; body: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  const t = useDict();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>("[data-cancel]")?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div ref={ref} className="fixed inset-0 z-[90] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body">
      <div className="absolute inset-0 bg-paper-950/80 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md border border-fg/10 bg-paper-900 p-6">
        <span className="grid h-11 w-11 place-items-center bg-absent/15 text-absent">
          <Icon name="trash" size={18} />
        </span>
        <h2 id="confirm-title" className="mt-5 font-display text-3xl">
          {title}
        </h2>
        <p id="confirm-body" className="mt-2 text-sm text-fg-dim">
          {body}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <span data-cancel tabIndex={-1} />
          <Button variant="ghost" onClick={onCancel}>
            {t.dash.cancel}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel ?? t.dash.delete}
          </Button>
        </div>
      </div>
    </div>
  );
}
