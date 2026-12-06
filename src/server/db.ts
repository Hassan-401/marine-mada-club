import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Cloudflare bindings + a thin D1 query helper. Every query in the app goes
 * through here with bound parameters (never string-built SQL).
 *
 * D1 allows at most 100 bound parameters per statement, so lists of ids are
 * passed as one JSON parameter and expanded with `json_each(?)` — see `inList`.
 */

export async function env(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env;
}

async function d1() {
  return (await env()).DB;
}

type Param = string | number | null | boolean | undefined;
const bind = (params: Param[]) => params.map((p) => (p === undefined ? null : typeof p === "boolean" ? (p ? 1 : 0) : p));

export async function all<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T[]> {
  const res = await (await d1()).prepare(sql).bind(...bind(params)).all<T>();
  return res.results;
}

export async function first<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T | null> {
  return (await (await d1()).prepare(sql).bind(...bind(params)).first<T>()) ?? null;
}

export async function run(sql: string, ...params: Param[]) {
  return (await d1()).prepare(sql).bind(...bind(params)).run();
}

/** A statement for `batch` — D1 runs a batch atomically (all or nothing). */
export async function stmt(sql: string, ...params: Param[]) {
  return (await d1()).prepare(sql).bind(...bind(params));
}

export async function batch(statements: (D1PreparedStatement | Promise<D1PreparedStatement>)[]) {
  if (!statements.length) return [];
  return (await d1()).batch(await Promise.all(statements));
}

/** `col IN (SELECT value FROM json_each(?))` with the list as one JSON parameter. */
export const inList = (ids: readonly string[]) => JSON.stringify(ids);

export const nowIso = () => new Date().toISOString();
