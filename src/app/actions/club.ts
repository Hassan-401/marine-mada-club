"use server";

import { z } from "zod";
import { isOwner, requireRole } from "@/services/auth";
import { currentLocale } from "@/services/locale";
import { all, batch, first, run, stmt } from "@/server/db";
import { newId } from "@/server/crypto";
import { auditStmt } from "@/server/guard";
import { insertStmt, mergeI18n, updateStmt } from "@/server/write";
import { checkImage, deleteImage, putImage } from "@/server/images";

/**
 * Club structure and extras: departments (members page), other activities and
 * their bookings, and the age-group category names. Every action re-checks the role.
 */

type Result = { ok: true; id: string } | { ok: false; error?: string; errors?: Record<string, string> };
const fieldErrors = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

/* ── Departments (admins) ─────────────────────────────────────── */

const deptSchema = z.object({ name: z.string().trim().min(2, "required").max(80), sortOrder: z.coerce.number().int().min(0).max(999).default(0) });

export async function saveDepartment(input: unknown, id?: string): Promise<Result> {
  const session = await requireRole("admin");
  const parsed = deptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  if (id && !(await first("SELECT 1 FROM departments WHERE id = ?", id))) return { ok: false, error: "notFound" };
  const recordId = id ?? newId("dp");
  const i18n = await mergeI18n("departments", id, await currentLocale(), { name_i18n: parsed.data.name });
  await batch([
    id ? updateStmt("departments", recordId, { sort_order: parsed.data.sortOrder, ...i18n }) : insertStmt("departments", { id: recordId, sort_order: parsed.data.sortOrder, ...i18n }),
    auditStmt(session.user.id, id ? "update" : "create", "department", recordId, parsed.data),
  ]);
  return { ok: true, id: recordId };
}

/** Members of a deleted department stay, without a department (hidden from the members page until moved). */
export async function deleteDepartment(id: string): Promise<Result> {
  const session = await requireRole("admin");
  const res = await batch([stmt("DELETE FROM departments WHERE id = ?", id), auditStmt(session.user.id, "delete", "department", id)]);
  if (!res[0]?.meta.changes) return { ok: false, error: "notFound" };
  return { ok: true, id };
}

/* ── Other activities (the owner edits; members book) ─────────── */

const activitySchema = z.object({ name: z.string().trim().min(2, "required").max(80), schedule: z.string().trim().min(2, "required").max(300), sortOrder: z.coerce.number().int().min(0).max(999).default(0) });

/** FormData: name, schedule, sortOrder, optional file (already resized in the browser). */
export async function saveActivity(formData: FormData, id?: string): Promise<Result> {
  const session = await requireRole("admin");
  if (!isOwner(session)) return { ok: false, error: "adminOnly" };
  const parsed = activitySchema.safeParse({ name: formData.get("name"), schedule: formData.get("schedule"), sortOrder: formData.get("sortOrder") || 0 });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const existing = id ? await first<{ image_key: string | null }>("SELECT image_key FROM activities WHERE id = ?", id) : null;
  if (id && !existing) return { ok: false, error: "notFound" };
  const recordId = id ?? newId("ac");
  const file = formData.get("file");
  let imageKey: string | undefined;
  if (file instanceof File && file.size > 0) {
    const img = checkImage(file);
    if (!img.ok) return { ok: false, errors: { file: img.error } };
    imageKey = await putImage("activities", recordId, img.file);
  }
  const i18n = await mergeI18n("activities", id, await currentLocale(), { name_i18n: parsed.data.name, schedule_i18n: parsed.data.schedule });
  const row = { sort_order: parsed.data.sortOrder, ...i18n, ...(imageKey ? { image_key: imageKey } : {}) };
  await batch([
    id ? updateStmt("activities", recordId, row) : insertStmt("activities", { id: recordId, ...row }),
    auditStmt(session.user.id, id ? "update" : "create", "activity", recordId, parsed.data),
  ]);
  if (imageKey) await deleteImage(existing?.image_key);
  return { ok: true, id: recordId };
}

export async function deleteActivity(id: string): Promise<Result> {
  const session = await requireRole("admin");
  if (!isOwner(session)) return { ok: false, error: "adminOnly" };
  const row = await first<{ image_key: string | null }>("SELECT image_key FROM activities WHERE id = ?", id);
  if (!row) return { ok: false, error: "notFound" };
  await batch([stmt("DELETE FROM activities WHERE id = ?", id), auditStmt(session.user.id, "delete", "activity", id)]);
  await deleteImage(row.image_key);
  return { ok: true, id };
}

/** A signed-in member books an activity (once; the club calls them back). */
export async function bookActivity(activityId: string): Promise<Result> {
  const session = await requireRole("admin", "coach", "media", "player");
  if (!(await first("SELECT 1 FROM activities WHERE id = ?", activityId))) return { ok: false, error: "notFound" };
  const id = newId("ab");
  await run("INSERT INTO activity_bookings (id, activity_id, user_id) VALUES (?, ?, ?) ON CONFLICT(activity_id, user_id) DO NOTHING", id, activityId, session.user.id);
  return { ok: true, id: activityId };
}

export async function cancelActivityBooking(activityId: string): Promise<Result> {
  const session = await requireRole("admin", "coach", "media", "player");
  await run("DELETE FROM activity_bookings WHERE activity_id = ? AND user_id = ? AND status = 'new'", activityId, session.user.id);
  return { ok: true, id: activityId };
}

/** Office and owner follow the bookings up. */
export async function setActivityBookingStatus(id: string, status: string): Promise<Result> {
  const session = await requireRole("admin");
  const ok = z.enum(["new", "contacted", "closed"]).safeParse(status);
  if (!ok.success) return { ok: false, error: "statusInvalid" };
  const res = await batch([stmt("UPDATE activity_bookings SET status = ? WHERE id = ?", ok.data, id), auditStmt(session.user.id, "status", "activity-booking", id, { status })]);
  if (!res[0]?.meta.changes) return { ok: false, error: "notFound" };
  return { ok: true, id };
}

export async function deleteActivityBooking(id: string): Promise<Result> {
  const session = await requireRole("admin");
  const res = await batch([stmt("DELETE FROM activity_bookings WHERE id = ?", id), auditStmt(session.user.id, "delete", "activity-booking", id)]);
  if (!res[0]?.meta.changes) return { ok: false, error: "notFound" };
  return { ok: true, id };
}

/* ── Category names of the age groups (owner, Site settings) ──── */

export async function saveCategories(input: unknown): Promise<Result> {
  const session = await requireRole("admin");
  if (!isOwner(session)) return { ok: false, error: "adminOnly" };
  const parsed = z.record(z.string().max(40), z.string().trim().max(40)).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const l = await currentLocale();
  const ids = new Set((await all<{ id: string }>("SELECT id FROM programs")).map((r) => r.id));
  const entries = Object.entries(parsed.data).filter(([id]) => ids.has(id));
  const stmts = await Promise.all(entries.map(async ([id, name]) => updateStmt("programs", id, await mergeI18n("programs", id, l, { category_i18n: name }))));
  await batch([...stmts, auditStmt(session.user.id, "update", "categories", "programs", parsed.data)]);
  return { ok: true, id: "programs" };
}
