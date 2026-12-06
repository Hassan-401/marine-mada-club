import "server-only";
import type { MediaItem, Notification, Player, Session } from "@/types/domain";
import { players } from "@/server/repo";
import { currentLocale } from "./locale";

/**
 * Authorization rules — enforced server-side for every read and write.
 * D1 has no row-level security, so these checks are the boundary:
 *   admin  → everything (media staff: Media and News only — see requireRole)
 *   coach  → players/sessions of the teams they lead or assist (coach_teams)
 *   player → only their own record (players.user_id)
 * The session (src/services/auth.ts) is re-read from D1 on every request, so
 * `coach.teamIds` and `player` always reflect the current links.
 */

export class ForbiddenError extends Error {
  status = 403;
  constructor(msg = "You do not have access to this resource.") {
    super(msg);
  }
}

export function coachTeamIds(session: Session) {
  return session.coach?.teamIds ?? [];
}

export function canViewPlayer(session: Session, player: Player) {
  switch (session.user.role) {
    case "admin":
      return session.user.adminLevel !== "media";
    case "coach":
      return coachTeamIds(session).includes(player.teamId) || player.coachIds.includes(session.coach?.id ?? "");
    case "player":
      return !!session.player && session.player.id === player.id && player.userId === session.user.id;
  }
}

/** Load a player the session may see. Same error for "missing" and "not yours" — never leak existence. */
export async function assertCanViewPlayer(session: Session, playerId: string) {
  if (session.user.role === "player" && session.player?.id !== playerId) throw new ForbiddenError();
  const [player] = await players(await currentLocale(), { ids: [playerId] });
  if (!player || !canViewPlayer(session, player)) throw new ForbiddenError();
  return player;
}

export function canEditPlayerRecords(session: Session, player: Player) {
  return (session.user.role === "admin" && session.user.adminLevel !== "media") || (session.user.role === "coach" && canViewPlayer(session, player));
}

/** `playerTeams` maps each linked player id to its team (needed for coach scope). */
export function canViewMedia(session: Session | null, item: MediaItem, playerTeams: Map<string, string> = new Map()) {
  if (item.visibility === "public") return true;
  if (!session) return false;
  if (session.user.role === "admin") return true;
  if (session.user.role === "coach") {
    const teams = coachTeamIds(session);
    return (!!item.teamId && teams.includes(item.teamId)) || item.playerIds.some((id) => teams.includes(playerTeams.get(id) ?? ""));
  }
  return !!session.player && item.playerIds.includes(session.player.id);
}

export function notificationVisibleTo(n: Notification, playerIds: string[], teamIds: string[]) {
  const a = n.audience;
  if (a.type === "all") return true;
  if (a.type === "team") return teamIds.includes(a.teamId);
  return playerIds.includes(a.playerId);
}
