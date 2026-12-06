"use client";

import Link from "@/i18n/Link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { mainNav, secondaryNav, site } from "@/lib/site";
import { splitLocale } from "@/i18n/config";
import { useDict } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { LinkButton } from "@/components/ui/Button";
import { gsap } from "@/components/animations/gsap";
import { useLenis } from "@/components/animations/SmoothScroll";
import { LanguageSwitch } from "./LanguageSwitch";

export function SiteNav() {
  const t = useDict();
  const { path } = splitLocale(usePathname());
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  // The home page opens on a dark film; everywhere else the nav sits on paper.
  const overDark = path === "/" && !solid && !open;

  // solid background after leaving the hero; hide on scroll down, reveal on scroll up
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      setHidden(y > 400 && y > last + 2);
      if (y < last - 2) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // close menus on navigation (render-time adjustment, no effect needed)
  const [prevPath, setPrevPath] = useState(path);
  if (prevPath !== path) {
    setPrevPath(path);
    setOpen(false);
  }

  // Menu open/close animation + scroll lock + Escape
  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open) {
      lenis?.stop();
      document.body.style.overflow = "hidden";
      gsap.set(el, { display: "flex" });
      if (!reduced) {
        gsap.fromTo(el, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "cinema" });
        gsap.fromTo(el.querySelectorAll("[data-m]"), { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.05, ease: "expo", delay: 0.25 });
        gsap.fromTo(el.querySelectorAll("[data-mf]"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, delay: 0.5 });
      }
      el.querySelector<HTMLElement>("a")?.focus();
    } else {
      lenis?.start();
      document.body.style.overflow = "";
      if (reduced) gsap.set(el, { display: "none" });
      else gsap.to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, ease: "cinema", onComplete: () => void gsap.set(el, { display: "none" }) });
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, lenis]);
  // Leaving the site (e.g. the menu's sign-in link) unmounts the nav with the menu
  // still open — release the scroll lock or the next page can't scroll.
  useEffect(() => () => void (document.body.style.overflow = ""), []);

  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <a href="#main" className="sr-only z-[100] bg-accent px-4 py-2 text-snow focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        {t.common.skipToContent}
      </a>
      <header
        className={cn(
          "site-nav fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color,opacity] duration-500 ease-[var(--ease-out-expo)]",
          solid && !open ? "border-b border-fg/[0.08] bg-paper-950/85 backdrop-blur-xl" : "border-b border-transparent",
          hidden && !open && "-translate-y-full",
          overDark && "theme-dark !bg-transparent",
        )}
      >
        <nav className="mx-auto flex h-[var(--nav-h)] max-w-[1240px] items-center justify-between gap-6 px-[var(--gutter)]" aria-label={t.common.mainNav}>
          <Link href="/" className="relative z-[60] shrink-0" aria-label={`${t.brand.fullName} — ${t.common.home}`}>
            <Logo />
          </Link>

          <ul className="hidden items-center gap-5 xl:flex">
            {mainNav.filter((item) => item.key !== "about").map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="group relative whitespace-nowrap py-2 text-sm font-medium text-fg/75 transition-colors hover:text-fg aria-[current=page]:text-fg"
                >
                  {t.nav[item.key]}
                  <span className={cn("absolute -bottom-0.5 start-0 h-px w-full origin-left bg-accent transition-transform duration-500 ease-[var(--ease-out-expo)] rtl:origin-right", isActive(item.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100")} />
                </Link>
              </li>
            ))}
          </ul>

          <div className="relative z-[60] flex items-center gap-2 sm:gap-3">
            <LanguageSwitch className="hidden sm:inline-flex" />
            <Link href="/portal" className="hidden items-center gap-2 whitespace-nowrap px-2 text-sm font-medium text-fg/75 transition-colors hover:text-fg md:inline-flex">
              <Icon name="user" size={14} />
              {t.common.myAccount}
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full border border-fg/20 transition-colors hover:border-fg xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t.common.closeMenu : t.common.openMenu}
            >
              <span className="relative block h-3 w-5">
                <span className={cn("absolute start-0 h-px w-5 bg-fg transition-all duration-500 ease-[var(--ease-out-expo)]", open ? "top-1.5 rotate-45" : "top-0")} />
                <span className={cn("absolute start-0 h-px w-5 bg-fg transition-all duration-500 ease-[var(--ease-out-expo)]", open ? "top-1.5 -rotate-45" : "top-3")} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile / tablet menu */}
      <div
        ref={menuRef}
        id="mobile-menu"
        className="fixed inset-0 z-40 hidden flex-col overflow-y-auto bg-paper-950 px-[var(--gutter)] pb-8 pt-[calc(var(--nav-h)+2rem)]"
        role="dialog"
        aria-modal="true"
        aria-label={t.common.siteMenu}
        data-lenis-prevent=""
      >
                <ul className="relative flex flex-col">
          {[...mainNav, ...secondaryNav].map((item) => (
            <li key={item.href} className="overflow-hidden border-b border-fg/[0.08]">
              <Link href={item.href} data-m className="flex items-center justify-between py-3.5 text-lg font-semibold aria-[current=page]:text-accent" aria-current={isActive(item.href) ? "page" : undefined}>
                {t.nav[item.key]}
                <Icon name="chevronRight" size={16} className="text-mute" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="relative mt-auto flex flex-col gap-3 pt-10 sm:flex-row">
          <div data-mf className="sm:flex-1">
            <LinkButton href="/portal" variant="outline" size="lg" icon="user" className="w-full">
              {t.common.myAccount}
            </LinkButton>
          </div>
        </div>
        <div data-mf className="relative mt-8 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-mute">
          <LanguageSwitch className="sm:hidden" />
          <a href={site.contact.phoneHref} dir="ltr">{site.contact.phone}</a>
          <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
        </div>
      </div>
    </>
  );
}
