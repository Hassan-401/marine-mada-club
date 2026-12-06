"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Safety net for scroll locks (menus, drawers, lightbox, intro set body overflow).
 * After every client-side navigation, if no modal is open any more, make sure the
 * page can scroll — a stuck lock is otherwise only cleared by a full reload.
 */
export function ScrollLockGuard() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = requestAnimationFrame(() => {
      const html = document.documentElement;
      if (html.hasAttribute("data-intro") || document.querySelector('[aria-modal="true"]')) return;
      document.body.style.overflow = "";
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  return null;
}
