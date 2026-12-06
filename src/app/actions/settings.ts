"use server";

import { z } from "zod";
import { requireOwner } from "@/services/auth";
import { SETTING_KEYS } from "@/services/settings";
import { flatten, type FieldErrors } from "@/lib/validation";
import { batch, first, stmt } from "@/server/db";
import { auditStmt } from "@/server/guard";

const schema = z.object({
  introVideo: z.string().max(40),
  addressAr: z.string().trim().max(200),
  addressEn: z.string().trim().max(200),
  mapQuery: z.string().trim().max(300),
});

/** Admin → Site settings. Only the club admin may change what the public site shows here. */
export async function saveSiteSettings(input: unknown): Promise<{ ok: true } | { ok: false; errors?: FieldErrors; error?: string }> {
  const session = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const d = parsed.data;
  if (d.introVideo && !(await first("SELECT 1 FROM media WHERE id = ? AND type = 'video' AND visibility = 'public'", d.introVideo))) {
    return { ok: false, errors: { introVideo: "invalid" } };
  }
  const now = new Date().toISOString();
  await batch([
    ...(Object.keys(SETTING_KEYS) as (keyof typeof SETTING_KEYS)[]).map((k) =>
      stmt("INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at", SETTING_KEYS[k], d[k], now),
    ),
    auditStmt(session.user.id, "update", "settings", null, d),
  ]);
  return { ok: true };
}
