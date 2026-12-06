import { env, first } from "@/server/db";
import { readSession } from "@/services/auth";

/**
 * Profile photos and activity images (R2 private bucket). The whole site is for
 * members, so any signed-in account may see them; nobody else. The `?v=` in the
 * URL changes with every upload, so a browser may cache each version for a while.
 */
const SOURCES = {
  avatar: "SELECT avatar_key k FROM users WHERE id = ?",
  activity: "SELECT image_key k FROM activities WHERE id = ?",
} as const;

export async function GET(_: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await ctx.params;
  if (!(kind in SOURCES) || !/^[A-Za-z0-9_-]{3,40}$/.test(id)) return notFound();
  if (!(await readSession())) return notFound();
  const row = await first<{ k: string | null }>(SOURCES[kind as keyof typeof SOURCES], id);
  if (!row?.k) return notFound();
  const obj = await (await env()).MEDIA_PRIVATE.get(row.k);
  if (!obj) return notFound();
  const headers = new Headers();
  headers.set("Content-Type", obj.httpMetadata?.contentType ?? "image/webp");
  headers.set("Content-Length", String(obj.size));
  headers.set("ETag", obj.httpEtag);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", "private, max-age=86400");
  return new Response(obj.body, { headers });
}

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
