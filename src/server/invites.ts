import "server-only";
import { headers } from "next/headers";
import { localePath, type Locale } from "@/i18n/config";
import { first, run, stmt, batch } from "./db";
import { randomToken, sha256 } from "./crypto";

/**
 * One-time access links. The academy has no email service, so an admin
 * creates the link and sends it to the player/coach (WhatsApp, SMS).
 *  - invite: first password for a new account
 *  - reset:  "forgot password" handled by the office
 * Only the SHA-256 of the token is stored; a link works once and expires.
 * Issuing a new link revokes the user's older unused links.
 */
const TTL_DAYS = { invite: 7, reset: 2 } as const;

export async function createAuthLink(userId: string, kind: "invite" | "reset", createdBy: string, locale: Locale) {
  const token = randomToken();
  const expires = new Date(Date.now() + TTL_DAYS[kind] * 86_400_000).toISOString();
  await batch([
    stmt("DELETE FROM auth_tokens WHERE user_id = ? AND used_at IS NULL", userId),
    stmt("INSERT INTO auth_tokens (id, user_id, kind, expires_at, created_by) VALUES (?, ?, ?, ?, ?)", await sha256(token), userId, kind, expires, createdBy),
  ]);
  return `${await origin()}${localePath(locale, `/portal/access/${token}`)}`;
}

/** The user a still-valid token belongs to (does not consume it). */
export async function peekAuthLink(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  return first<{ id: string; user_id: string; kind: "invite" | "reset"; phone: string; status: string }>(
    `SELECT t.id, t.user_id, t.kind, u.phone, u.status FROM auth_tokens t JOIN users u ON u.id = t.user_id
     WHERE t.id = ? AND t.used_at IS NULL AND t.expires_at > ? AND u.status != 'suspended'`,
    await sha256(token),
    new Date().toISOString(),
  );
}

/** Atomically mark the token used; returns false if it was already used. */
export async function consumeAuthLink(tokenHash: string) {
  const res = await run("UPDATE auth_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL", new Date().toISOString(), tokenHash);
  return res.meta.changes === 1;
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  return process.env.NEXT_PUBLIC_SITE_URL ?? "";
}
