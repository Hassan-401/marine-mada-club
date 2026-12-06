import "server-only";
import { headers } from "next/headers";
import { first, stmt } from "./db";
import { newId } from "./crypto";

/**
 * Abuse protection and audit trail.
 * `rateLimit` is a fixed-window counter in D1 — one atomic upsert per call.
 */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number, subject?: string) {
  const who = subject ?? (await clientIp());
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = nowSec - (nowSec % windowSeconds);
  const row = await first<{ count: number }>(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN window_start = excluded.window_start THEN count + 1 ELSE 1 END,
       window_start = excluded.window_start
     RETURNING count`,
    `${bucket}:${who}`,
    windowStart,
  );
  return (row?.count ?? 0) <= limit;
}

export async function clientIp() {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/** Audit-log statement, to include in the same batch as the write it describes. */
export function auditStmt(userId: string, action: "create" | "update" | "delete" | string, entity: string, entityId: string | null, diff?: unknown) {
  return stmt(
    "INSERT INTO audit_log (id, user_id, action, entity, entity_id, diff_json) VALUES (?, ?, ?, ?, ?, ?)",
    newId("au"),
    userId,
    action,
    entity,
    entityId,
    diff === undefined ? null : JSON.stringify(diff).slice(0, 8000),
  );
}

export async function audit(...args: Parameters<typeof auditStmt>) {
  const s = await auditStmt(...args);
  await s.run();
}

