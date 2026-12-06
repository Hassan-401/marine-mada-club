"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, SplitText, useGSAP, ScrollTrigger } from "@/components/animations/gsap";
import { useLenis } from "@/components/animations/SmoothScroll";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { LiveDot } from "@/components/ui/Section";
import Link from "@/i18n/Link";
import { useDict } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { INTRO_SEEN_KEY as SEEN_KEY } from "./intro-script";

/** Seconds into the film at which the post-whistle transition begins. */
const TRANSITION_AT = 8.85;
/** After its first play, the film repeats this many times before the background starts rotating. */
const FILM_REPEATS = 2;
/** How long a still holds in the rotation (the video slide runs its full length). */
const STILL_MS = 6500;

type Phase = "boot" | "intro" | "transition" | "hero";
type Slide = { kind: "video" } | { kind: "image"; slug: string };

/**
 * Home hero. One <video> is both the intro film and the hero background, so
 * the handover is a single continuous shot:
 *
 *   intro film (always muted — the site's sound is the intro song, see IntroSong.tsx), letterboxed
 *   → whistle: motion-blur push-in, letterbox opens, hero copy arrives
 *   → film repeats ×2 muted → background alternates film / team photos (slow zoom-in)
 *
 * The intro runs on the first visit only (decided pre-paint by intro-script.ts).
 */
export function HeroIntro({ nextMatch, stills }: { nextMatch?: { label: string; when: string; href: string } | null; stills: string[] }) {
  const t = useDict();
  const h = t.hero;
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const blurNode = useRef<SVGFEGaussianBlurElement>(null);
  const [phase, setPhase] = useState<Phase>("boot");
  const [paused, setPaused] = useState(false);
  const [slide, setSlide] = useState(-1); // -1 = film phase, ≥0 = index into rotation
  const transitioned = useRef(false);
  const plays = useRef(0);
  const introPlayed = useRef(false);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  // film, still, film, still … — the drone shot keeps returning between team photos
  const rotation: Slide[] = stills.flatMap((slug) => [{ kind: "image", slug } as Slide, { kind: "video" } as Slide]);

  /* ── Hero copy entrance ────────────────────────────────────── */
  const revealHero = useCallback((fromIntro: boolean) => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const q = gsap.utils.selector(el);
    gsap.set(q("[data-hero-content]"), { autoAlpha: 1 });
    if (reduced) return;

    const rtl = document.documentElement.dir === "rtl";
    const title = q("[data-hero-title]")[0];
    // Arabic must not be split into characters (it breaks letter joining)
    const split = SplitText.create(title, { type: rtl ? "lines,words" : "lines,chars", mask: "lines", linesClass: "split-line" });
    const tl = gsap.timeline({ defaults: { ease: "expo" } });
    if (!fromIntro) tl.fromTo(q("[data-hero-media]"), { scale: 1.18 }, { scale: 1, duration: 2.4 }, 0);
    tl.from(q("[data-hero-eyebrow] > *"), { yPercent: 120, opacity: 0, duration: 1, stagger: 0.08 }, fromIntro ? 0.15 : 0.3)
      .from(rtl ? split.words : split.chars, { yPercent: 115, duration: 1.25, stagger: rtl ? 0.09 : 0.022 }, "<0.1")
      .from(q("[data-hero-sub]"), { y: 30, opacity: 0, duration: 1.1 }, "-=0.9")
      .from(q("[data-hero-bar] > *"), { y: 20, opacity: 0, duration: 0.9, stagger: 0.06 }, "-=0.8")
      .from(q("[data-hero-line]"), { scaleX: 0, transformOrigin: rtl ? "right" : "left", duration: 1.6 }, "-=1.1");
  }, []);

  /* ── Whistle: push-in + motion blur → letterbox opens → hero ─ */
  const runTransition = useCallback(() => {
    if (transitioned.current) return;
    transitioned.current = true;
    setPhase("transition");
    const v = video.current!;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const blur = { v: 0 };
    const setBlur = () => {
      if (fine && blurNode.current) blurNode.current.setAttribute("stdDeviation", `${blur.v * 0.22} ${blur.v}`);
      else v.style.filter = blur.v > 0.1 ? `blur(${blur.v * 0.45}px)` : "";
    };
    if (v.paused) v.play().catch(() => {});

    const tl = gsap.timeline({
      onComplete: () => {
        document.documentElement.removeAttribute("data-intro");
        document.body.style.overflow = "";
        lenisRef.current?.start();
        setPhase("hero");
        ScrollTrigger.refresh();
      },
    });
    tl.to(blur, { v: 26, duration: 0.5, ease: "power2.in", onUpdate: setBlur }, 0)
      .to("[data-film]", { scale: 1.16, duration: 0.55, ease: "power3.in" }, 0)
      .to(blur, { v: 0, duration: 1.2, ease: "expo.out", onUpdate: setBlur }, 0.5)
      .to("[data-film]", { scale: 1, duration: 1.6, ease: "expo.out" }, 0.5)
      .to("[data-letterbox]", { scaleY: 0, duration: 1, ease: "cinema" }, 0.15)
      .to("[data-intro-ui]", { opacity: 0, duration: 0.4 }, 0)
      .add(() => revealHero(true), 0.75)
      .add(() => {}, 1.8);
  }, [revealHero]);

  /* ── Start the film (muted) ─────────────────────────────────── */
  const startIntro = useCallback(
    () => {
      const v = video.current!;
      setPhase("intro");
      v.currentTime = 0;
      v.muted = true;
      let raf = 0;
      const tick = () => {
        if (v.duration && progress.current) progress.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
        if (v.currentTime >= TRANSITION_AT) runTransition();
        else raf = requestAnimationFrame(tick);
      };
      // If the network can't deliver the film quickly, don't hold the visitor hostage.
      const failSafe = window.setTimeout(() => v.readyState < 3 && runTransition(), 4500);
      const onPlaying = () => {
        window.clearTimeout(failSafe);
        // Mark as seen once it actually plays, so leaving mid-film never replays it.
        try {
          localStorage.setItem(SEEN_KEY, "1");
        } catch {}
        introPlayed.current = true;
        raf = requestAnimationFrame(tick);
        gsap.fromTo("[data-intro-caption]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.4, delay: 0.8, stagger: 0.15 });
      };
      v.addEventListener("playing", onPlaying, { once: true });
      v.addEventListener("error", runTransition, { once: true });
      return v.play().catch((e: DOMException) => {
        window.clearTimeout(failSafe);
        cancelAnimationFrame(raf);
        v.removeEventListener("playing", onPlaying);
        v.removeEventListener("error", runTransition);
        throw e;
      });
    },
    [runTransition],
  );

  /* ── Boot ──────────────────────────────────────────────────── */
  useGSAP(
    () => {
      const html = document.documentElement;
      const willPlay = html.getAttribute("data-intro") === "play";
      const q = gsap.utils.selector(root);
      const v = video.current!;

      if (!willPlay) {
        setPhase("hero");
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
        else v.play().catch(() => setPaused(true));
        revealHero(false);
        return;
      }

      gsap.set(q("[data-hero-content]"), { autoAlpha: 0 });
      document.body.style.overflow = "hidden";
      window.scrollTo(0, 0);
      startIntro().catch(runTransition);
    },
    { scope: root },
  );

  // Leaving the page mid-intro must not leave the scroll locked
  useEffect(
    () => () => {
      if (!document.documentElement.hasAttribute("data-intro")) return;
      document.documentElement.removeAttribute("data-intro");
      document.body.style.overflow = "";
      lenisRef.current?.start();
    },
    [],
  );

  // Keep Lenis paused while the intro owns the screen
  useEffect(() => {
    if (phase === "intro" || phase === "transition") lenis?.stop();
  }, [phase, lenis]);

  /* ── Film repeats, then the rotation ───────────────────────── */
  const onEnded = () => {
    const v = video.current!;
    if (phase === "intro") return runTransition();
    plays.current += 1;
    // during the film phase: replay until the repeats are used up
    if (slide === -1) {
      // the sound-on intro counts as the first play; returning visitors just get the repeats
      const filmPlays = introPlayed.current ? 1 + FILM_REPEATS : FILM_REPEATS;
      if (plays.current < filmPlays) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else setSlide(0);
      return;
    }
    // in the rotation the video slide hands over when it ends
    if (rotation[slide]?.kind === "video") setSlide((s) => (s + 1) % rotation.length);
  };

  // Rotation driver: stills advance on a timer; the video slide restarts the film.
  useEffect(() => {
    if (slide < 0 || paused) return;
    const current = rotation[slide];
    const v = video.current!;
    if (current.kind === "video") {
      v.currentTime = 0;
      v.play().catch(() => {});
      return;
    }
    v.pause();
    const id = window.setTimeout(() => setSlide((s) => (s + 1) % rotation.length), STILL_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide, paused]);

  // Ken Burns on the active still
  useGSAP(
    () => {
      if (slide < 0 || rotation[slide]?.kind !== "image") return;
      const el = root.current?.querySelector<HTMLElement>(`[data-still="${slide}"]`);
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(el, { scale: 1.02 }, { scale: 1.16, duration: STILL_MS / 1000 + 1.4, ease: "none" });
    },
    { scope: root, dependencies: [slide] },
  );

  /* ── Scroll-out: stadium recedes as the site takes over ────── */
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
        tl.to(q("[data-hero-parallax]"), { yPercent: 22, ease: "none" }, 0)
          .to(q("[data-hero-shade]"), { opacity: 0.85, ease: "none" }, 0)
          .to(q("[data-hero-content]"), { yPercent: -18, opacity: 0, ease: "none" }, 0);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const togglePause = () => {
    const v = video.current;
    if (!v) return;
    if (paused) {
      if (slide < 0 || rotation[slide]?.kind === "video") v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const showFilm = slide < 0 || rotation[slide]?.kind === "video";
  const introOn = phase === "boot" || phase === "intro" || phase === "transition";

  return (
    <section ref={root} className="theme-dark relative h-svh min-h-[620px] w-full overflow-hidden bg-paper-950" aria-label={h.regionLabel}>
      {/* SVG directional motion-blur filter */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="mm-motion-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur ref={blurNode} in="SourceGraphic" stdDeviation="0 0" />
        </filter>
      </svg>

      {/* ── Stage: one film + the team stills ── */}
      <div data-hero-parallax className="absolute inset-0">
        <div data-hero-media className="absolute inset-0 will-change-transform" aria-roledescription="carousel" aria-label={h.slideLabel}>
          <div data-film className={cn("absolute inset-0 transition-opacity duration-[1200ms] ease-in-out", showFilm ? "opacity-100" : "opacity-0")}>
            <video
              ref={video}
              className="h-full w-full object-cover [filter:url(#mm-motion-blur)]"
              poster="/media/video/intro-poster.webp"
              muted
              playsInline
              preload="auto"
              onEnded={onEnded}
              aria-label={h.introVideoLabel}
            >
              <source src="/media/video/intro-540.mp4" type="video/mp4" media="(max-width: 767px)" />
              <source src="/media/video/intro-720.webm" type="video/webm" />
              <source src="/media/video/intro-720.mp4" type="video/mp4" />
            </video>
          </div>
          {/* stills mount once the rotation is near, so they never compete with the film for bandwidth */}
          {slide >= 0 &&
            rotation.map((s, i) =>
              s.kind === "image" ? (
                <div key={i} className={cn("absolute inset-0 overflow-hidden transition-opacity duration-[1200ms] ease-in-out", slide === i ? "opacity-100" : "opacity-0")} aria-hidden={slide !== i}>
                  <div data-still={i} className="h-full w-full will-change-transform">
                    <Img slug={s.slug} alt="" sizes="100vw" placeholder={false} className="h-full w-full" />
                  </div>
                </div>
              ) : null,
            )}
        </div>
      </div>
      <div data-hero-shade className="pointer-events-none absolute inset-0 bg-paper-950 opacity-0" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,7,10,0.6)_0%,rgba(18,7,10,0)_28%,rgba(18,7,10,0.18)_55%,rgba(18,7,10,0.93)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(18,7,10,0.55)_100%)]" />

      {/* ── Hero content ── */}
      <div data-hero-content className="relative z-10 mx-auto flex h-full max-w-[1240px] flex-col justify-end px-[var(--gutter)] pb-6 pt-[calc(var(--nav-h)+1rem)] sm:pb-8">
        <div data-hero-eyebrow className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 overflow-hidden sm:mb-7">
          <span className="eyebrow">{h.eyebrowCity}</span>
        </div>

        <h1 data-hero-title className="max-w-[18ch] font-display text-[clamp(2.25rem,5.2vw,4.5rem)] leading-[1.08] rtl:text-[clamp(1.9rem,4.2vw,3.6rem)] rtl:leading-[1.35]">
          <span className="block">{h.line1}</span>
          <span className="block">{h.line2}</span>
          <span className="block text-accent">{h.line3}</span>
        </h1>

        <p data-hero-sub className="mt-6 max-w-[52ch] text-[0.95rem] leading-relaxed text-fg-dim sm:text-base md:mt-8">
          {h.sub}
        </p>

        <div data-hero-line className="mt-8 h-px w-full bg-fg/15 sm:mt-10" />
        <div data-hero-bar className="flex items-center justify-between gap-4 pt-4 text-xs text-fg-dim sm:text-sm">
          <span className="hidden items-center gap-3 sm:flex">
            <span className="relative block h-8 w-[1px] overflow-hidden bg-fg/20">
              <span className="absolute inset-x-0 top-0 h-3 bg-accent [animation:scroll-cue_2s_var(--ease-in-out-quart)_infinite]" />
            </span>
            {h.scroll}
          </span>
          {nextMatch && (
            <Link href={nextMatch.href} className="group flex min-w-0 items-center gap-3 hover:text-fg">
              <LiveDot />
              <span className="text-mute">{h.nextMatch}</span>
              <span className="truncate text-fg">{nextMatch.label}</span>
              <span className="hidden text-mute md:inline">{nextMatch.when}</span>
            </Link>
          )}
          <span className="flex shrink-0 items-center gap-1">
            {/* slide pips */}
            {slide >= 0 && (
              <span className="me-3 hidden items-center gap-1.5 sm:flex" aria-hidden>
                {rotation.map((_, i) => (
                  <span key={i} className={cn("h-1 rounded-full transition-all duration-500", slide === i ? "w-5 bg-accent" : "w-1 bg-fg/30")} />
                ))}
              </span>
            )}
            <button type="button" onClick={togglePause} className="flex items-center gap-2 px-1 hover:text-fg" aria-label={paused ? h.playBg : h.pauseBg}>
              <Icon name={paused ? "play" : "pause"} size={14} />
              <span className="hidden sm:inline">{paused ? t.common.play : t.common.pause}</span>
            </button>
          </span>
        </div>
      </div>

      {/* ── Intro chrome (letterbox, captions, controls) — only while the film owns the screen ── */}
      {introOn && (
        <div className="intro-overlay pointer-events-none fixed inset-0 z-[80] hidden" role="region" aria-label={h.introRegion}>
          <div data-letterbox className="absolute inset-x-0 top-0 h-[7vh] origin-top bg-black" />
          <div data-letterbox className="absolute inset-x-0 bottom-0 h-[7vh] origin-bottom bg-black" />

          {
            <div data-intro-ui className="pointer-events-auto absolute inset-0">
              <div className="absolute start-[var(--gutter)] top-[calc(7vh+1.25rem)] text-sm text-fg/80">
                <p data-intro-caption className="opacity-0">
                  {h.introCaption1}
                </p>
                <p data-intro-caption className="mt-1 text-mute opacity-0">
                  {h.introCaption2}
                </p>
              </div>
              <div className="absolute end-[var(--gutter)] top-[calc(7vh+1rem)] flex gap-2">
                <button
                  type="button"
                  onClick={runTransition}
                  className="flex h-10 items-center gap-2 rounded-full border border-fg/25 bg-black/40 px-4 text-sm backdrop-blur transition-colors hover:border-fg"
                >
                  {h.skip}
                  <Icon name="arrow" size={14} />
                </button>
              </div>
              <div className="absolute inset-x-[var(--gutter)] bottom-[calc(7vh+1.25rem)] h-px bg-fg/15">
                <div ref={progress} className="h-px origin-left scale-x-0 bg-accent rtl:origin-right" />
              </div>
            </div>
          }
        </div>
      )}
    </section>
  );
}
