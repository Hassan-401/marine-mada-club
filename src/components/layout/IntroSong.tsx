"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useDict } from "@/i18n/client";

const SRC = "/media/audio/intro-song.mp3"; // the club song, seconds 20–39 (fades baked in)

declare global {
  interface Window {
    __mmSongs?: Set<string>;
  }
}

/**
 * Plays the club song once each time a signed-in member opens the website (every full page
 * load — not again on in-site navigation). Browsers only allow sound after the
 * visitor has interacted with the page, so when autoplay is blocked the song
 * starts on the first tap / click / key press instead. A small button stops it.
 * Each `src` plays once per page load (the welcome clip doesn't block the site song).
 */
export function IntroSong({ src = SRC }: { src?: string }) {
  const t = useDict();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const played = (window.__mmSongs ??= new Set());
    if (played.has(src)) return;
    played.add(src);
    const a = new Audio(src);
    a.preload = "auto";
    audio.current = a;
    a.addEventListener("playing", () => setPlaying(true));
    a.addEventListener("ended", () => setPlaying(false));
    a.addEventListener("pause", () => setPlaying(false));

    const events = ["pointerdown", "keydown", "touchend", "click"] as const;
    const off = () => events.forEach((e) => window.removeEventListener(e, onGesture, true));
    function onGesture() {
      off();
      if (a.paused && a.currentTime === 0) a.play().catch(() => {});
    }
    a.play().catch(() => events.forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true })));
    // another video with sound started (the club film): stop the song for good
    const stop = () => {
      off();
      a.pause();
    };
    window.addEventListener("mm:pause-song", stop);

    return () => {
      off();
      window.removeEventListener("mm:pause-song", stop);
      a.pause();
    };
  }, [src]);

  if (!playing) return null;
  return (
    <button
      type="button"
      onClick={() => audio.current?.pause()}
      className="fixed bottom-4 start-4 z-[70] flex h-10 items-center gap-2 rounded-full border border-fg/20 bg-paper-950/80 px-4 text-xs font-medium text-fg backdrop-blur transition-colors hover:border-fg/50"
    >
      <Icon name="mute" size={14} />
      {t.common.stopMusic}
    </button>
  );
}
