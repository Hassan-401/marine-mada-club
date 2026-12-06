"use client";

import { useCallback, useEffect, useRef } from "react";
import type { MediaItem } from "@/types/domain";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { gsap } from "@/components/animations/gsap";
import { useLenis } from "@/components/animations/SmoothScroll";
import { fmtDate } from "@/lib/time";
import { useDict, useLocale } from "@/i18n/client";

/** Accessible media lightbox: focus-trapped dialog, ← → Esc, swipe-friendly. */
export function Lightbox({ items, index, onClose, onIndex }: { items: MediaItem[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }) {
  const t = useDict();
  const locale = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const open = index !== null;
  const item = open ? items[index] : null;

  const go = useCallback((d: number) => index !== null && onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    lenis?.stop();
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    gsap.fromTo(ref.current, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      const rtl = document.documentElement.dir === "rtl";
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
      if (e.key === "Tab") {
        const f = ref.current!.querySelectorAll<HTMLElement>("button, video, a");
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      lenis?.start();
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open, lenis, onClose, go]);

  useEffect(() => {
    if (!open) return;
    gsap.fromTo(ref.current!.querySelector("[data-stage]"), { scale: 0.96, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "expo" });
  }, [index, open]);

  // swipe
  const touch = useRef<number | null>(null);

  if (!item) return null;
  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="theme-dark fixed inset-0 z-[90] flex flex-col bg-paper-950/97 backdrop-blur-sm"
      data-lenis-prevent=""
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go((dx < 0 ? 1 : -1) * (document.documentElement.dir === "rtl" ? -1 : 1));
        touch.current = null;
      }}
    >
      <div className="flex items-center justify-between gap-4 px-[var(--gutter)] py-4">
        <p className="min-w-0 truncate text-xs font-medium">
          <span className="text-accent">{String(index! + 1).padStart(2, "0")}</span>
          <span className="text-mute"> / {String(items.length).padStart(2, "0")}</span>
          <span className="ms-4">{item.title}</span>
        </p>
        <button data-close type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center border border-fg/20 hover:border-fg" aria-label={t.common.close}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-[var(--gutter)] pb-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div data-stage className="flex h-full max-h-full w-full items-center justify-center">
          {item.url ? (
            item.type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploaded file served by /api/media
              <img src={item.url} alt={item.title} className="h-full w-full object-contain" />
            ) : (
              <video key={item.url} src={item.url} className="max-h-full max-w-full" controls autoPlay playsInline aria-label={item.title} />
            )
          ) : item.type === "image" ? (
            <Img slug={item.src} sizes="100vw" fit="contain" placeholder={false} className="h-full w-full" imgClassName="h-full" />
          ) : (
            <video key={item.src} className="max-h-full max-w-full" controls autoPlay playsInline poster={`/media/video/${item.src}-poster.webp`} aria-label={item.title}>
              <source src={`/media/video/${item.src}.mp4`} type="video/mp4" />
            </video>
          )}
        </div>
        <button type="button" onClick={() => go(-1)} className="absolute start-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center border border-fg/15 bg-paper-950/60 hover:border-fg sm:start-[var(--gutter)]" aria-label={t.common.previous}>
          <Icon name="chevronLeft" size={20} />
        </button>
        <button type="button" onClick={() => go(1)} className="absolute end-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center border border-fg/15 bg-paper-950/60 hover:border-fg sm:end-[var(--gutter)]" aria-label={t.common.next}>
          <Icon name="chevronRight" size={20} />
        </button>
      </div>
      <p className="px-[var(--gutter)] pb-5 text-center text-xs font-medium text-mute">
        {t.enums.mediaCategory[item.category]} · {fmtDate(item.date, locale)}
      </p>
    </div>
  );
}
