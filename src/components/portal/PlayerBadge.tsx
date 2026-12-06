/** The signed-in player's name card (sidebar / drawer). */
export function PlayerBadge({ number, name, meta }: { number: number; name: string; meta: string }) {
  return (
    <div className="flex w-full items-center gap-3 border border-fg/10 bg-paper-950 p-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center bg-maroon font-display text-xl text-snow">{number || "—"}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{name}</span>
        <span className="block text-xs font-medium text-mute">{meta}</span>
      </span>
    </div>
  );
}
