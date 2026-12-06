import "server-only";
import { headers } from "next/headers";
import { encode } from "uqr";

/**
 * Player QR codes. The code holds `/p/<player id>`, which only redirects —
 * staff land on the player's file, the player on their own profile, anyone
 * else on the sign-in page. No personal data is encoded in the image.
 */
export async function playerQrUrl(playerId: string) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = host ? `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "");
  return `${origin}/p/${playerId}`;
}

/** Compact SVG (one path, horizontal runs merged), black on white with a quiet zone. */
export function qrSvg(text: string) {
  const { data, size } = encode(text, { ecc: "M", border: 2 });
  let d = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let w = 1;
      while (x + w < size && row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w - 1;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
