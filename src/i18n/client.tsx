"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { localePath, type Locale } from "./config";
import type { Dict } from "./dictionaries/en";

const I18nContext = createContext<{ locale: Locale; dict: Dict } | null>(null);

export function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: ReactNode }) {
  return <I18nContext.Provider value={{ locale, dict }}>{children}</I18nContext.Provider>;
}

function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("I18nProvider missing");
  return ctx;
}

export const useLocale = () => useI18n().locale;
export const useDict = () => useI18n().dict;

/** Locale-aware path builder for client components. */
export function useHref() {
  const locale = useLocale();
  return useCallback((path: string) => localePath(locale, path), [locale]);
}

/** router.push / replace that keep the current language. */
export function useLocaleRouter() {
  const router = useRouter();
  const href = useHref();
  return {
    push: (path: string) => router.push(href(path)),
    replace: (path: string) => router.replace(href(path)),
    refresh: () => router.refresh(),
  };
}
