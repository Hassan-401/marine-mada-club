"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/animations/gsap";
import { Crest } from "@/components/ui/Logo";

import { usePathname } from "next/navigation";

// Last path we transitioned into. Comparing paths (rather than a "first run"
// flag) keeps React StrictMode's double-invoked effects from replaying it.
let lastPath: string | null = null;

/**
 * Route-enter transition: a maroon panel with the crest wipes away to reveal
 * the incoming page. Skipped on the very first paint (the intro owns that).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const curtain = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const pathname = usePathname();

  useGSAP(() => {
    const isFirst = lastPath === null || lastPath === pathname;
    lastPath = pathname;
    if (isFirst || prefersReducedMotion()) {
      gsap.set(curtain.current, { display: "none" });
      return;
    }
    const tl = gsap.timeline();
    tl.set(curtain.current, { display: "grid", clipPath: "inset(0% 0% 0% 0%)" })
      .fromTo(curtain.current!.querySelector("svg"), { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "power2.out" })
      .to(curtain.current, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.9, ease: "cinema" }, "+=0.05")
      .fromTo(content.current, { y: 60, opacity: 0.4 }, { y: 0, opacity: 1, duration: 1.1, ease: "expo", clearProps: "transform,opacity" }, "<0.1")
      .set(curtain.current, { display: "none" });
  });

  return (
    <>
      <div ref={curtain} aria-hidden className="fixed inset-0 z-[70] hidden place-items-center bg-maroon">
        <Crest className="h-20" />
      </div>
      <div ref={content}>{children}</div>
    </>
  );
}
