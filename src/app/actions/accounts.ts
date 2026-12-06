"use server";

import { z } from "zod";
import { requireOwner, endAllSessions } from "@/services/auth";
import { normalizePhone } from "@/lib/phone";
import { batch, first, stmt } from "@/server/db";
import { hashPassword, newId } from "@/server/crypto";
import { auditStmt } from "@/server/guard";
import { insertStmt } from "@/server/write";
import { currentLocale } from "@/services/locale";

/**
 * Owner-only account management: office ("إداري") and media staff accounts. The owner
 * sets the password and sends it to the person. Every action re-checks the owner.
 */

type Result = { ok: true; id: string } | { ok: false; error?: string; errors?: Record<string, string> };

const password = z.string().min(8, "passwordShort").max(200);

const officeSchema = z.object({
  name: z.string().trim().min(2, "required").max(80),
  phone: z.string().trim().max(24).transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)),
  password,
  /** media → Media and News only */
  level: z.enum(["office", "media"]).default("office"),
});

/** Add an office or media account with the password the owner chose; the owner sends them the number and password. */
export async function addOfficeAccount(input: unknown): Promise<Result> {
  const session = await requireOwner();
  const parsed = officeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const { name, phone, level } = parsed.data;
  if (await first("SELECT 1 FROM users WHERE phone = ?", phone)) return { ok: false, errors: { phone: "phoneTaken" } };
  const id = newId("us");
  const l = await currentLocale();
  await batch([
    insertStmt("users", { id, role: "admin", admin_level: "office", admin_scope: level === "media" ? "media" : null, phone, name_i18n: JSON.stringify({ [l]: name }), password_hash: await hashPassword(parsed.data.password), status: "active" }),
    auditStmt(session.user.id, "create", "office", id, { name, phone, level }),
  ]);
  return { ok: true, id };
}

/** Owner sets a new password for an office account (signs them out everywhere). */
export async function setOfficePassword(userId: string, input: unknown): Promise<Result> {
  const session = await requireOwner();
  const parsed = password.safeParse(input);
  if (!parsed.success) return { ok: false, errors: { password: "passwordShort" } };
  if (!(await first("SELECT 1 FROM users WHERE id = ? AND role = 'admin' AND admin_level = 'office'", userId))) return { ok: false, error: "notFound" };
  await batch([
    stmt("UPDATE users SET password_hash = ?, status = CASE WHEN status = 'invited' THEN 'active' ELSE status END WHERE id = ?", await hashPassword(parsed.data), userId),
    stmt("DELETE FROM auth_tokens WHERE user_id = ?", userId),
    auditStmt(session.user.id, "password", "office", userId),
  ]);
  await endAllSessions(userId);
  return { ok: true, id: userId };
}

/** Remove an office admin (never the owner): deletes the login and signs them out. */
export async function removeOfficeAccount(userId: string): Promise<Result> {
  const session = await requireOwner();
  const row = await first("SELECT 1 FROM users WHERE id = ? AND role = 'admin' AND admin_level = 'office'", userId);
  if (!row) return { ok: false, error: "notFound" };
  await endAllSessions(userId);
  await batch([stmt("DELETE FROM users WHERE id = ? AND admin_level = 'office'", userId), auditStmt(session.user.id, "delete", "office", userId)]);
  return { ok: true, id: userId };
}
