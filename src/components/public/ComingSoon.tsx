import { Crest } from "@/components/ui/Logo";
import { getDict } from "@/i18n/server";

/** Calm placeholder for a section the club hasn't published anything in yet. */
export async function ComingSoon({ text }: { text?: string }) {
  const t = await getDict();
  return (
    <div className="card flex flex-col items-center gap-4 px-6 py-14 text-center">
      <Crest className="h-14 opacity-80" />
      <p className="max-w-[44ch] text-fg-dim">{text ?? t.common.comingSoon}</p>
    </div>
  );
}
