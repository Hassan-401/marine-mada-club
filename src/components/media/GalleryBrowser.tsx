"use client";

import { useMemo, useState } from "react";
import type { MediaCategory, MediaItem } from "@/types/domain";
import { MediaCard } from "./MediaCard";
import { Lightbox } from "./Lightbox";
import { cn } from "@/lib/cn";
import { gsap } from "@/components/animations/gsap";
import { useDict } from "@/i18n/client";

const CATS: (MediaCategory | "all")[] = ["all", "matchday", "training", "tournaments", "behind-the-scenes"];

/** Filterable, uniform square grid + lightbox. */
export function GalleryBrowser({ items, lockBadges = false, emptyText }: { items: MediaItem[]; lockBadges?: boolean; emptyText?: string }) {
  const t = useDict();
  const [cat, setCat] = useState<(typeof CATS)[number]>("all");
  const [open, setOpen] = useState<number | null>(null);
  const shown = useMemo(() => (cat === "all" ? items : items.filter((i) => i.category === cat)), [cat, items]);

  const choose = (k: typeof cat) => {
    setCat(k);
    requestAnimationFrame(() => gsap.fromTo("[data-gallery-item]", { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.8, ease: "expo" }));
  };

  return (
    <div>
      <div role="tablist" aria-label={t.media.filter} className="-mx-[var(--gutter)] mb-6 flex gap-2 overflow-x-auto px-[var(--gutter)] scrollbar-none">
        {CATS.map((c) => {
          const count = c === "all" ? items.length : items.filter((i) => i.category === c).length;
          return (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => choose(c)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                cat === c ? "border-fg bg-fg text-paper-950" : "border-fg/15 text-fg-dim hover:border-fg/40 hover:text-fg",
              )}
            >
              {c === "all" ? t.common.all : t.enums.mediaCategory[c]}
              <span className={cat === c ? "text-paper-950/60" : "text-faint"}>{count}</span>
            </button>
          );
        })}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-fg/15 p-10 text-center text-mute">{emptyText ?? t.media.empty}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {shown.map((m, i) => (
            <li key={m.id} data-gallery-item className="aspect-square">
              <MediaCard item={m} onOpen={() => setOpen(i)} className="h-full" lockBadge={lockBadges && m.visibility === "private"} sizes="(min-width:1024px) 25vw, 50vw" />
            </li>
          ))}
        </ul>
      )}
      <Lightbox items={shown} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </div>
  );
}
