"use client";

import Link from "@/i18n/Link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Crest } from "@/components/ui/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { logout } from "@/app/actions/auth";
import { gsap } from "@/components/animations/gsap";
import { cn } from "@/lib/cn";
import { splitLocale, tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";

export type NavItem = { href: string; label: string; icon: IconName; badge?: number; mobile?: boolean };
export type NavGroup = { title?: string; items: NavItem[] };

/**
 * Shared shell for the Player Portal and Admin.
 * ≥1024px: fixed sidebar. <1024px: top bar + slide-in drawer, plus a
 * bottom tab bar for the most-used destinations (items with `mobile`).
 */
export function DashboardShell({
  children,
  groups,
  area,
  user,
  sidebarTop,
  topRight,
}: {
  children: ReactNode;
  groups: NavGroup[];
  area: string;
  user: { name: string; role: string; avatar?: string };
  sidebarTop?: ReactNode;
  topRight?: ReactNode;
}) {
  const t = useDict();
  const locale = useLocale();
  const { path: pathname } = splitLocale(usePathname());
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDivElement>(null);
  const root = groups[0]?.items[0]?.href ?? "/";
  const isActive = (href: string) => (href === root ? pathname === href : pathname.startsWith(href));
  const all = groups.flatMap((g) => g.items);
  const mobileTabs = all.filter((i) => i.mobile).slice(0, 4);

  // close menus on navigation (render-time adjustment, no effect needed)
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    const el = drawer.current;
    if (!el) return;
    if (open) {
      document.body.style.overflow = "hidden";
      gsap.fromTo(el.querySelector("[data-panel]"), { xPercent: document.documentElement.dir === "rtl" ? 100 : -100 }, { xPercent: 0, duration: 0.5, ease: "expo" });
      gsap.fromTo(el.querySelector("[data-scrim]"), { opacity: 0 }, { opacity: 1, duration: 0.3 });
      el.querySelector<HTMLElement>("a")?.focus();
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      // also runs on unmount (sign-out / link to the website with the drawer open)
      if (open) document.body.style.overflow = "";
    };
  }, [open]);

  // Page enter animation for dashboard content
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!main.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(main.current.querySelectorAll("[data-dash]"), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.05, ease: "expo", clearProps: "transform,opacity" });
  }, [pathname]);

  const nav = (
    <nav aria-label={tf(t.dash.navLabel, { area })} className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className="mb-2 px-3 text-xs font-medium text-faint">{g.title}</p>}
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("group relative flex items-center gap-3 px-3 py-2.5 text-sm transition-colors", active ? "bg-fg/[0.06] text-fg" : "text-fg-dim hover:bg-fg/[0.03] hover:text-fg")}
                  >
                    <span className={cn("absolute inset-y-1.5 start-0 w-0.5 bg-accent transition-transform", active ? "scale-y-100" : "scale-y-0")} />
                    <Icon name={item.icon} size={17} className={active ? "text-accent" : "text-mute group-hover:text-fg"} />
                    <span className="flex-1">{item.label}</span>
                    {!!item.badge && <span className="min-w-5 rounded-full bg-accent px-1.5 text-center font-mono text-xs leading-5 text-paper-950">{item.badge}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const userBlock = (
    <div className="border-t border-fg/10 p-4">
      <div className="flex items-center gap-3">
        {user.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="grid h-9 w-9 place-items-center bg-maroon font-display text-base text-snow">
            {user.name
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("")}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{user.name}</span>
          <span className="block text-xs font-medium text-mute">{user.role}</span>
        </span>
        <form action={logout.bind(null, locale)}>
          <button type="submit" className="grid h-9 w-9 place-items-center text-mute transition-colors hover:text-fg" aria-label={t.dash.signOut} title={t.dash.signOut}>
            <Icon name="logout" size={17} />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh bg-paper-950 lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#dash-main" className="sr-only z-[100] bg-accent px-4 py-2 text-paper-950 focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        {t.dash.skip}
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col border-e border-fg/10 bg-paper-900 lg:flex">
        <Link href={root} className="flex items-center gap-3 border-b border-fg/10 px-5 py-4">
          <Crest className="h-10" />
          <span className="leading-none">
            <span className="block font-display text-xl rtl:text-lg">{t.brand.name}</span>
            <span className="text-xs font-medium text-accent">{area}</span>
          </span>
        </Link>
        {sidebarTop && <div className="border-b border-fg/10 p-3">{sidebarTop}</div>}
        {nav}
        {userBlock}
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-fg/10 bg-paper-950/85 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 lg:hidden">
            <button type="button" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center border border-fg/15" aria-label={t.dash.openNav} aria-expanded={open} aria-controls="dash-drawer">
              <Icon name="menu" size={18} />
            </button>
            <Link href={root} className="flex items-center gap-2">
              <Crest className="h-8" />
              <span className="text-xs font-medium text-accent max-xs:hidden">{area}</span>
            </Link>
          </div>
          <div className="hidden text-xs font-medium text-mute lg:block">{all.find((i) => isActive(i.href))?.label}</div>
          <div className="flex items-center gap-2">{topRight}</div>
        </header>

        <main id="dash-main" ref={main} className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom tabs */}
      {mobileTabs.length > 0 && (
        <nav aria-label={t.dash.quickNav} className="fixed inset-x-0 bottom-0 z-30 grid border-t border-fg/10 bg-paper-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" style={{ gridTemplateColumns: `repeat(${mobileTabs.length + 1}, 1fr)` }}>
          {mobileTabs.map((tab) => (
            <Link key={tab.href} href={tab.href} aria-current={isActive(tab.href) ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-xs font-medium", isActive(tab.href) ? "text-accent" : "text-mute")}>
              <span className="relative">
                <Icon name={tab.icon} size={19} />
                {!!tab.badge && <span className="absolute -end-2 -top-1 h-2 w-2 rounded-full bg-accent" />}
              </span>
              {tab.label.split(" ")[0]}
            </Link>
          ))}
          <button type="button" onClick={() => setOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-mute">
            <Icon name="grid" size={19} />
            {t.dash.more}
          </button>
        </nav>
      )}

      {/* Drawer */}
      {open && (
        <div ref={drawer} id="dash-drawer" className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={tf(t.dash.menuLabel, { area })}>
          <div data-scrim className="absolute inset-0 bg-paper-950/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div data-panel className="absolute inset-y-0 start-0 flex w-[86%] max-w-[320px] flex-col bg-paper-900">
            <div className="flex items-center justify-between border-b border-fg/10 px-4 py-3">
              <span className="flex items-center gap-2">
                <Crest className="h-9" />
                <span className="text-xs font-medium text-accent">{area}</span>
              </span>
              <button type="button" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center" aria-label={t.dash.closeNav}>
                <Icon name="close" size={18} />
              </button>
            </div>
            {sidebarTop && <div className="border-b border-fg/10 p-3">{sidebarTop}</div>}
            {nav}
            {userBlock}
          </div>
        </div>
      )}
    </div>
  );
}
