import { env, first, all } from "@/server/db";
import { readSession } from "@/services/auth";
import { coachTeamIds } from "@/services/policies";

/**
 * Serves uploaded media from R2. Public items are cacheable; private items are
 * only streamed to admins, coaches of a linked team/player, and parents of a
 * linked player — checked on every request, never cached by shared caches.
 * Unknown ids and forbidden items both return 404 (no existence leak).
 */
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(id)) return notFound();
  const item = await first<{ r2_key: string | null; visibility: string; mime: string | null; team_id: string | null }>(
    "SELECT r2_key, visibility, mime, team_id FROM media WHERE id = ?",
    id,
  );
  if (!item?.r2_key) return notFound();

  if (item.visibility !== "public" && !(await canView(id, item.team_id))) return notFound();

  const e = await env();
  const bucket = item.visibility === "public" ? e.MEDIA_PUBLIC : e.MEDIA_PRIVATE;
  const range = parseRange(request.headers.get("range"));
  const obj = await bucket.get(item.r2_key, range ? { range } : undefined);
  if (!obj) return notFound();

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Content-Type", item.mime ?? headers.get("Content-Type") ?? "application/octet-stream");
  headers.set("ETag", obj.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", item.visibility === "public" ? "public, max-age=86400" : "private, no-store");
  if (item.visibility !== "public") headers.set("X-Robots-Tag", "noindex");

  if (range && "offset" in range) {
    const start = range.offset ?? 0;
    const end = range.length ? start + range.length - 1 : obj.size - 1;
    headers.set("Content-Range", `bytes ${start}-${end}/${obj.size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(obj.size));
  return new Response(obj.body, { headers });
}

async function canView(mediaId: string, teamId: string | null) {
  const session = await readSession();
  if (!session) return false;
  if (session.user.role === "admin") return true;
  const linked = await all<{ player_id: string; team_id: string | null }>(
    "SELECT mp.player_id, p.team_id FROM media_players mp JOIN players p ON p.id = mp.player_id WHERE mp.media_id = ?",
    mediaId,
  );
  if (session.user.role === "coach") {
    const teams = coachTeamIds(session);
    return (!!teamId && teams.includes(teamId)) || linked.some((l) => !!l.team_id && teams.includes(l.team_id));
  }
  return !!session.player && linked.some((l) => l.player_id === session.player!.id);
}

/** "bytes=start-end" → R2 range (single range only). */
function parseRange(header: string | null): R2Range | undefined {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return undefined;
  if (!m[1]) return { suffix: Number(m[2]) };
  const offset = Number(m[1]);
  return m[2] ? { offset, length: Number(m[2]) - offset + 1 } : { offset };
}

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
