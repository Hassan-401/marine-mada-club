import { z } from "zod";
import { batch, env, first } from "@/server/db";
import { newId } from "@/server/crypto";
import { auditStmt } from "@/server/guard";
import { insertStmt } from "@/server/write";
import { sizedBody } from "@/server/storage";
import { readSession } from "@/services/auth";
import { currentLocale } from "@/services/locale";
import type { MediaItem } from "@/types/domain";

/**
 * Admin upload: one file per request (multipart/form-data), streamed into R2.
 * Public files go to MEDIA_PUBLIC, private files to MEDIA_PRIVATE — the private
 * bucket has no public URL and is only readable through /api/media/[id].
 */
const MAX_BYTES = 95 * 1024 * 1024; // Workers request bodies are capped at 100 MB

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/heic": "heic",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const meta = z.object({
  title: z.string().trim().min(3, "title").max(100),
  category: z.enum(["matchday", "training", "tournaments", "behind-the-scenes"]),
  visibility: z.enum(["public", "private"]),
  playerIds: z.array(z.string().max(40)).max(100),
  teamId: z.string().max(40).optional().or(z.literal("")),
  orientation: z.enum(["landscape", "portrait", "square"]).default("landscape"),
});

const fail = (status: number, error: string, errors?: Record<string, string>) => Response.json({ ok: false, error, errors }, { status });

export async function POST(request: Request) {
  const session = await readSession();
  if (!session || session.user.role !== "admin") return fail(403, "adminOnly");
  // Same-origin check (CSRF): the browser always sends Origin on POST.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return fail(403, "adminOnly");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024) return fail(413, "fileSize", { files: "fileSize" });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "uploadFailed");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail(400, "files", { files: "files" });
  if (file.size > MAX_BYTES) return fail(413, "fileSize", { files: "fileSize" });
  const ext = EXT[file.type];
  if (!ext) return fail(415, "fileType", { files: "fileType" });

  let playerIds: unknown = [];
  try {
    playerIds = JSON.parse(String(form.get("playerIds") ?? "[]"));
  } catch {
    /* validated below */
  }
  const parsed = meta.safeParse({
    title: form.get("title"),
    category: form.get("category"),
    visibility: form.get("visibility"),
    playerIds,
    teamId: form.get("teamId") ?? "",
    orientation: form.get("orientation") ?? undefined,
  });
  if (!parsed.success) return fail(400, "check", Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), /^[a-zA-Z]+$/.test(i.message) ? i.message : "invalid"])));
  const d = parsed.data;
  if (d.visibility === "private" && !d.playerIds.length && !d.teamId) return fail(400, "privateLink", { playerIds: "privateLink" });
  if (d.teamId && !(await first("SELECT 1 FROM teams WHERE id = ?", d.teamId))) return fail(400, "check", { teamId: "team" });
  if (d.playerIds.length) {
    const found = await first<{ c: number }>("SELECT count(*) c FROM players WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify([...new Set(d.playerIds)]));
    if (found?.c !== new Set(d.playerIds).size) return fail(400, "check", { playerIds: "invalid" });
  }

  const id = newId("md");
  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id}.${ext}`;
  const e = await env();
  const bucket = d.visibility === "public" ? e.MEDIA_PUBLIC : e.MEDIA_PRIVATE;
  await bucket.put(key, await sizedBody(file.stream(), file.size, () => file.arrayBuffer()), { httpMetadata: { contentType: file.type }, customMetadata: { uploadedBy: session.user.id, mediaId: id } });

  const l = await currentLocale();
  const date = now.toISOString().slice(0, 10);
  const type = file.type.startsWith("video/") ? "video" : "image";
  try {
    await batch([
      insertStmt("media", {
        id,
        type,
        r2_key: key,
        mime: file.type,
        bytes: file.size,
        title_i18n: JSON.stringify({ [l]: d.title }),
        category: d.category,
        visibility: d.visibility,
        team_id: d.teamId || null,
        date,
        orientation: d.orientation,
        uploaded_by: session.user.id,
      }),
      ...d.playerIds.map((p) => insertStmt("media_players", { media_id: id, player_id: p })),
      auditStmt(session.user.id, "upload", "media", id, { visibility: d.visibility, bytes: file.size }),
    ]);
  } catch (err) {
    await bucket.delete(key); // don't leave an orphaned file behind
    console.error("[media upload]", err);
    return fail(500, "uploadFailed");
  }

  const item: MediaItem = {
    id,
    type,
    src: "",
    url: `/api/media/${id}`,
    title: d.title,
    category: d.category,
    visibility: d.visibility,
    playerIds: d.playerIds,
    teamId: d.teamId || undefined,
    date,
    orientation: d.orientation,
  };
  return Response.json({ ok: true, item });
}
