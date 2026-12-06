"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Crest } from "@/components/ui/Logo";
import { useDict } from "@/i18n/client";

/**
 * The club's intro video, under the hero. Chosen by the club in Admin → Site
 * settings (falls back to a built-in clip). Plays with sound on demand only;
 * starting it stops the intro song.
 */
export function ClubFilm({ src, poster }: { src: string; poster?: string }) {
  const t = useDict();
  const F = t.home.film;
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    const v = video.current;
    if (!v) return;
    window.dispatchEvent(new Event("mm:pause-song"));
    setPlaying(true);
    v.play().catch(() => setPlaying(false));
  };

  return (
    <section className="theme-dark relative overflow-hidden bg-paper-950 py-16 text-fg md:py-28" aria-labelledby="club-film">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_45%,rgba(122,21,39,0.55),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
      <Crest className="pointer-events-none absolute -bottom-24 -end-20 h-[28rem] opacity-[0.05]" sizes="360px" />
      <div className="relative mx-auto max-w-[1240px] px-[var(--gutter)]">
        <div className="mx-auto mb-8 max-w-2xl text-center md:mb-12">
          <p className="eyebrow !text-accent">{F.eyebrow}</p>
          <h2 id="club-film" className="mt-3 font-display text-[clamp(2rem,4.5vw,3.5rem)] leading-tight rtl:text-[clamp(1.7rem,3.6vw,2.8rem)]">
            {F.title}
          </h2>
          <p className="mt-3 text-fg-dim">{F.lead}</p>
        </div>
        <div className="relative mx-auto max-w-4xl overflow-hidden rounded-2xl bg-black shadow-[0_40px_120px_-30px_rgba(0,0,0,0.8)] ring-1 ring-accent/25">
          <video
            ref={video}
            src={src}
            poster={poster}
            preload="metadata"
            playsInline
            controls={playing}
            onPause={() => video.current?.ended && setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="mx-auto block max-h-[78svh] w-full bg-black object-contain"
            aria-label={F.title}
          />
          {!playing && (
            <button type="button" onClick={play} className="group absolute inset-0 grid place-items-center bg-gradient-to-t from-black/50 via-black/10 to-transparent" aria-label={F.play}>
              <span className="grid h-20 w-20 place-items-center rounded-full bg-maroon text-snow shadow-2xl ring-4 ring-snow/20 transition-transform duration-500 group-hover:scale-110 sm:h-24 sm:w-24">
                <Icon name="play" size={30} className="translate-x-0.5 rtl:-translate-x-0.5" />
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
