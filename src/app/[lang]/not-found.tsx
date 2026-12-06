import Link from "@/i18n/Link";
import { Crest } from "@/components/ui/Logo";
import { getDict } from "@/i18n/server";

export default async function NotFound() {
  const t = await getDict();
  const n = t.pages.notFound;
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden px-[var(--gutter)] text-center">
      <div className="relative">
        <Crest className="mx-auto h-20" />
        <p className="eyebrow mt-8">{n.eyebrow}</p>
        <h1 className="mt-4 font-display text-giant">{n.title}</h1>
        <p className="mx-auto mt-6 max-w-[42ch] text-fg-dim">{n.text}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-6 text-xs font-medium rtl:text-sm">
          <Link href="/" className="text-accent hover:text-fg">
            {n.back}
          </Link>
          <Link href="/programs" className="text-fg-dim hover:text-fg">
            {t.nav.programs}
          </Link>
          <Link href="/contact" className="text-fg-dim hover:text-fg">
            {t.nav.contact}
          </Link>
        </div>
      </div>
    </main>
  );
}
