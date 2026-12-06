"use client";

import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";

/** Server actions return error codes; this turns them into text in the current language. */
export function useErr() {
  const t = useDict();
  return (code?: string, n?: number) => (code ? tf(t.dash.errors[code] ?? (t.validation as Record<string, string>)[code] ?? code, { n: n ?? "" }) : undefined);
}
