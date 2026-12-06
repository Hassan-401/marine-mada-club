import { notFound, redirect } from "next/navigation";
import { localePath } from "@/i18n/config";
import { getLocale } from "@/i18n/server";
import { readSession } from "@/services/auth";
import { canViewPlayer } from "@/services/policies";
import * as repo from "@/server/repo";

/**
 * Target of a player's QR code. Decides where the scan lands:
 *   admin / the player's coach → the player's file in the dashboard
 *   the player themself         → their profile in the Player Portal
 *   not signed in               → sign-in, then back here
 *   anyone else                 → their own home (nothing about the player is shown)
 */
export default async function PlayerQrTarget({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, locale, session] = await Promise.all([params, getLocale(), readSession()]);
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(id)) notFound();
  const here = localePath(locale, `/p/${id}`);
  if (!session) redirect(`${localePath(locale, "/portal/login")}?next=${encodeURIComponent(here)}`);
  const [player] = await repo.players(locale, { ids: [id] });
  const home = localePath(locale, session.user.role === "player" ? "/portal" : "/admin");
  if (!player || !canViewPlayer(session, player)) redirect(home);
  redirect(localePath(locale, session.user.role === "player" ? "/portal/profile" : `/admin/players/${player.slug}`));
}
