import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, Session } from "@/types/domain";
import { localePath } from "@/i18n/config";
import { all, env, first, run } from "@/server/db";
import { randomToken, sha256 } from "@/server/crypto";
import * as repo from "@/server/repo";
import { currentLocale } from "./locale";

/**
 * Authentication.
 *  - Passwords: PBKDF2-SHA256 (src/server/crypto.ts), never stored in clear.
 *  - Sessions: the HttpOnly cookie holds a random 256-bit token; D1 stores only
 *    its SHA-256 (`auth_sessions`), so tokens can't be lifted from the database.
 *  - Every protected page/action goes through `requireRole`, which re-reads the
 *    session (and the user's status) from D1 on each request.
 */
export const SESSION_COOKIE = "mm_session";

const TTL: Record<Role, number> = { player: 60 * 60 * 24 * 30, coach: 60 * 60 * 12, admin: 60 * 60 * 12 };

/** Demo sign-ins by phone (only offered while DEMO_MODE=1). */
export const DEMO_ACCOUNTS = {
  player: "01000000101",
  coach: "01000000011",
  admin: "01000000001",
} as const satisfies Record<Role, string>;

export async function isDemoMode() {
  return String((await env()).DEMO_MODE) === "1";
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

/** Current session, read once per request. */
export const readSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const row = await first<{ user_id: string; expires_at: string }>("SELECT user_id, expires_at FROM auth_sessions WHERE id = ?", await sha256(token));
  if (!row || row.expires_at < new Date().toISOString()) return null;
  const locale = await currentLocale();
  const user = await repo.userById(row.user_id, locale);
  if (!user || user.status === "suspended") return null;
  const [player] = user.role === "player" ? await repo.players(locale, { userId: user.id }) : [];
  if (user.role === "player" && !player) return null;
  const [coach] = user.role === "coach" ? await repo.coaches(locale, { userId: user.id }) : [];
  return { user, player, coach };
});

/**
 * "media" is not a role of its own: media staff are admins limited to Media and News.
 * They pass only where "media" is listed — `requireRole("admin")` alone keeps them out.
 */
export type Gate = Role | "media";

export const isMediaOnly = (session: Session) => session.user.role === "admin" && session.user.adminLevel === "media";

export async function requireRole(...roles: Gate[]): Promise<Session> {
  const session = await readSession();
  const l = await currentLocale();
  if (!session) redirect(localePath(l, "/portal/login"));
  const media = isMediaOnly(session);
  if (!roles.includes(media ? "media" : session.user.role)) {
    redirect(localePath(l, session.user.role === "player" ? "/portal" : media ? "/admin/media" : "/admin"));
  }
  return session;
}

/** The club owner: manages staff accounts and site settings (office admins cannot). */
export async function requireOwner(): Promise<Session> {
  const session = await requireRole("admin");
  if (session.user.adminLevel !== "owner") redirect(localePath(await currentLocale(), "/admin"));
  return session;
}

export const isOwner = (session: Session) => session.user.role === "admin" && session.user.adminLevel === "owner";

/** Create a session row and set the cookie (call from a server action). */
export async function startSession(userId: string, role: Role) {
  const token = randomToken();
  const h = await headers();
  const expires = new Date(Date.now() + TTL[role] * 1000).toISOString();
  await run(
    "INSERT INTO auth_sessions (id, user_id, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?)",
    await sha256(token),
    userId,
    expires,
    h.get("cf-connecting-ip"),
    h.get("user-agent")?.slice(0, 200),
  );
  await run("UPDATE users SET last_login_at = ? WHERE id = ?", new Date().toISOString(), userId);
  // Opportunistic cleanup of this user's expired sessions.
  await run("DELETE FROM auth_sessions WHERE user_id = ? AND expires_at < ?", userId, new Date().toISOString());
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(TTL[role]));
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await run("DELETE FROM auth_sessions WHERE id = ?", await sha256(token));
  jar.delete(SESSION_COOKIE);
}

/** Sign a user out everywhere (password change, suspension). */
export async function endAllSessions(userId: string) {
  await run("DELETE FROM auth_sessions WHERE user_id = ?", userId);
}

/** `phone` must already be normalised (lib/phone.ts). */
export async function findUserByPhone(phone: string) {
  return first<{ id: string; role: Role; status: string; password_hash: string | null }>("SELECT id, role, status, password_hash FROM users WHERE phone = ?", phone);
}

/** Users that a session's role switch can target (demo mode only). */
export async function demoUser(role: Role) {
  const [row] = await all<{ id: string }>("SELECT id FROM users WHERE phone = ? AND status = 'active'", DEMO_ACCOUNTS[role]);
  return row?.id ?? null;
}
