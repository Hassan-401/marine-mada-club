import { Crest } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

/** Our crest, or a neutral monogram badge for opponents (we don't use other clubs' marks). */
export function TeamBadge({ ours, short, className }: { ours?: boolean; short?: string; className?: string }) {
  if (ours) return <Crest className={cn("h-12 sm:h-14", className)} />;
  return (
    <span className={cn("grid h-12 w-11 place-items-center border border-fg/20 bg-paper-800 font-wide text-xs sm:h-14 sm:w-12", className)} style={{ clipPath: "polygon(50% 0,100% 12%,100% 62%,50% 100%,0 62%,0 12%)" }} aria-hidden>
      {short}
    </span>
  );
}
