"use server";

import { isOwner, requireRole } from "@/services/auth";
import { batch, first, stmt } from "@/server/db";
import { auditStmt } from "@/server/guard";
import { checkImage, deleteImage, fileUrl, putImage } from "@/server/images";

type Result = { ok: true; avatar?: string } | { ok: false; error: string };

/** Anyone may change their own photo; the club owner may change anyone's. */
async function allowed(userId: string) {
  const session = await requireRole("admin", "coach", "media", "player");
  if (session.user.id !== userId && !isOwner(session)) return null;
  const row = await first<{ avatar_key: string | null }>("SELECT avatar_key FROM users WHERE id = ?", userId);
  return row ? { session, oldKey: row.avatar_key } : null;
}

export async function setAvatar(userId: string, formData: FormData): Promise<Result> {
  const ok = await allowed(String(userId));
  if (!ok) return { ok: false, error: "adminOnly" };
  const img = checkImage(formData.get("file"));
  if (!img.ok) return { ok: false, error: img.error };
  const key = await putImage("avatars", userId, img.file);
  await batch([stmt("UPDATE users SET avatar_key = ? WHERE id = ?", key, userId), auditStmt(ok.session.user.id, "avatar", "user", userId)]);
  await deleteImage(ok.oldKey);
  return { ok: true, avatar: fileUrl("avatar", userId, key) };
}

export async function removeAvatar(userId: string): Promise<Result> {
  const ok = await allowed(String(userId));
  if (!ok) return { ok: false, error: "adminOnly" };
  await batch([stmt("UPDATE users SET avatar_key = NULL WHERE id = ?", userId), auditStmt(ok.session.user.id, "avatar-remove", "user", userId)]);
  await deleteImage(ok.oldKey);
  return { ok: true };
}
