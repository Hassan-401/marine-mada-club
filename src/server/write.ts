import "server-only";
import type { Locale } from "@/i18n/config";
import { first, stmt } from "./db";
import { setI18n } from "./i18n";

/**
 * Write helpers. Table and column names always come from code (never from
 * input); values are always bound parameters.
 */

type Val = string | number | null | boolean | undefined;

/** Merge one language into existing bilingual columns: { name_i18n: "…" } → JSON values. */
export async function mergeI18n(table: string, id: string | undefined, locale: Locale, values: Record<string, unknown>) {
  const cols = Object.keys(values);
  const row = id ? await first<Record<string, unknown>>(`SELECT ${cols.join(", ")} FROM ${table} WHERE id = ?`, id) : null;
  return Object.fromEntries(cols.map((c) => [c, setI18n(row?.[c], locale, values[c])])) as Record<string, string>;
}

export function insertStmt(table: string, row: Record<string, Val>) {
  const cols = Object.keys(row);
  return stmt(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, ...cols.map((c) => row[c]));
}

export function updateStmt(table: string, id: string, row: Record<string, Val>) {
  const cols = Object.keys(row);
  return stmt(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, ...cols.map((c) => row[c]), id);
}

/** Replace all rows of a link table for one owner: DELETE + INSERTs (use inside a batch). */
export function relinkStmts(table: string, ownerCol: string, ownerId: string, otherCol: string, ids: string[], extra?: (id: string, i: number) => Record<string, Val>) {
  return [
    stmt(`DELETE FROM ${table} WHERE ${ownerCol} = ?`, ownerId),
    ...ids.map((id, i) => insertStmt(table, { [ownerCol]: ownerId, [otherCol]: id, ...(extra?.(id, i) ?? {}) })),
  ];
}

export async function exists(table: string, id: string) {
  return !!(await first(`SELECT 1 FROM ${table} WHERE id = ?`, id));
}

/** URL slug from a (possibly Arabic) title; unique within the table. */
export async function uniqueSlug(table: string, text: string, fallback: string, selfId?: string) {
  const base =
    text
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || fallback.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await first<{ id: string }>(`SELECT id FROM ${table} WHERE slug = ?`, slug);
    if (!hit || hit.id === selfId) return slug;
    slug = `${base}-${i}`;
  }
}
