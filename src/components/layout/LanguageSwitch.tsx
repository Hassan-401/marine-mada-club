"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { localePath, otherLocale, splitLocale } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";

/** Links to the same page in the other language. */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useDict();
  const { path } = splitLocale(usePathname());
  const target = otherLocale(locale);
  return (
    <NextLink
      href={localePath(target, path)}
      hrefLang={target}
      lang={target}
      aria-label={t.common.languageLabel}
      className={cn("inline-flex h-9 items-center justify-center rounded-full border border-fg/20 px-3.5 text-[0.8rem] font-medium transition-colors hover:border-fg/50", target === "ar" ? "font-[family-name:var(--font-alexandria)]" : "text-xs", className)}
    >
      {t.common.language}
    </NextLink>
  );
}
