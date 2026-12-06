import "server-only";
import { env } from "@/server/db";
import { randomToken } from "@/server/crypto";

/**
 * Small images (profile photos, activity pictures) kept in the private R2 bucket and
 * served by /api/files to signed-in members. The browser already resizes them to WebP
 * (src/lib/resizeImage.ts); the server re-checks the type and the size.
 */
const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
export const MAX_IMAGE_BYTES = 900 * 1024;

export type ImageCheck = { ok: true; file: File } | { ok: false; error: "fileType" | "imageSize" | "files" };

export function checkImage(value: FormDataEntryValue | null): ImageCheck {
  if (!(value instanceof File) || value.size === 0) return { ok: false, error: "files" };
  if (!TYPES[value.type]) return { ok: false, error: "fileType" };
  if (value.size > MAX_IMAGE_BYTES) return { ok: false, error: "imageSize" };
  return { ok: true, file: value };
}

/** Store under `<prefix>/<owner id>/<random>.<ext>`; the random part doubles as the cache version. */
export async function putImage(prefix: "avatars" | "activities", ownerId: string, file: File) {
  const key = `${prefix}/${ownerId}/${randomToken().slice(0, 16).replace(/[^A-Za-z0-9]/g, "x")}.${TYPES[file.type]}`;
  await (await env()).MEDIA_PRIVATE.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return key;
}

export async function deleteImage(key: string | null | undefined) {
  if (key) await (await env()).MEDIA_PRIVATE.delete(key).catch(() => {});
}

/** Public URL of a stored image (the file name part busts caches after a change). */
export function fileUrl(kind: "avatar" | "activity", id: string, key: string | null | undefined) {
  if (!key) return undefined;
  const v = key.slice(key.lastIndexOf("/") + 1, key.lastIndexOf("."));
  return `/api/files/${kind}/${id}?v=${v}`;
}
