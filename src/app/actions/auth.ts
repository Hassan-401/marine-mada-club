"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { demoUser, endAllSessions, endSession, findUserByPhone, isDemoMode, requireRole, startSession } from "@/services/auth";
import type { Role } from "@/types/domain";
import { defaultLocale, isLocale, localePath, type Locale } from "@/i18n/config";
import { first, run } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { clientIp, rateLimit } from "@/server/guard";
import { consumeAuthLink, peekAuthLink } from "@/server/invites";
import { normalizePhone } from "@/lib/phone";

const home = (role: Role, l: Locale) => localePath(l, role === "player" ? "/portal" : "/admin");
const asLocale = (v: unknown): Locale => (typeof v === "string" && isLocale(v) ? v : defaultLocale);

/** Only follow same-site, private-area paths after login (no open redirects). */
function safeNext(v: unknown, role: Role) {
  if (typeof v !== "string" || !v.startsWith("/") || v.startsWith("//")) return null;
  // /p/<id> is a player's QR code: it decides where to go once signed in.
  if (/^\/(en\/)?p\/[A-Za-z0-9_-]{3,40}$/.test(v)) return v;
  const allowed = role === "player" ? /^\/(en\/)?portal(\/|$)/ : /^\/(en\/)?admin(\/|$)/;
  return allowed.test(v) && !v.includes("/portal/login") ? v : null;
}

const loginSchema = z.object({ phone: z.string().max(40), password: z.string().min(1).max(200) });

type LoginError = "errInput" | "errWrong" | "errRate" | "errPending" | "errDeclined";

/** Errors are dictionary keys (portal.login.*) so the form shows them in the visitor's language. */
export async function login(_: unknown, formData: FormData): Promise<{ error?: LoginError; phone?: string }> {
  const lang = asLocale(formData.get("lang"));
  const parsed = loginSchema.safeParse({ phone: formData.get("phone"), password: formData.get("password") });
  const phone = parsed.success ? normalizePhone(parsed.data.phone) : null;
  // echo the number back so the form keeps it after a failed attempt
  const typed = String(formData.get("phone") ?? "").slice(0, 40);
  if (!parsed.success || !phone) return { error: "errInput", phone: typed };
  // Throttle by IP and by account to slow down password guessing.
  const ip = await clientIp();
  if (!(await rateLimit("login-ip", 20, 600, ip)) || !(await rateLimit("login-acct", 8, 600, phone))) return { error: "errRate", phone: typed };
  const user = await findUserByPhone(phone);
  if (!user) {
    // A sign-up still waiting for the academy: tell the player (only with the right password).
    const app = await first<{ status: string; password_hash: string | null }>(
      "SELECT status, password_hash FROM registration_applications WHERE phone = ? AND player_id IS NULL ORDER BY created_at DESC LIMIT 1",
      phone,
    );
    if (app?.password_hash && (await verifyPassword(parsed.data.password, app.password_hash))) return { error: app.status === "declined" ? "errDeclined" : "errPending", phone: typed };
    await verifyPassword(parsed.data.password, null); // same timing as a real check
    return { error: "errWrong", phone: typed };
  }
  const valid = await verifyPassword(parsed.data.password, user.password_hash);
  // One generic message for unknown user / wrong password / suspended — no account enumeration.
  if (!valid || user.status === "suspended") return { error: "errWrong", phone: typed };
  if (user.status === "invited") await run("UPDATE users SET status = 'active' WHERE id = ?", user.id);
  await startSession(user.id, user.role);
  redirect(safeNext(formData.get("next"), user.role) ?? home(user.role, lang));
}

/** One-click demo sign-in. Disabled unless DEMO_MODE=1. */
export async function loginAs(role: Role, lang: string) {
  if (!(await isDemoMode()) || !["player", "coach", "admin"].includes(role)) return;
  const userId = await demoUser(role);
  if (!userId) return;
  await startSession(userId, role);
  redirect(home(role, asLocale(lang)));
}

export async function logout(lang: string) {
  await endSession();
  redirect(localePath(asLocale(lang), "/portal/login"));
}

const passwordSchema = z
  .object({ token: z.string().min(20).max(100), password: z.string().min(8, "errShort").max(200), confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "errMatch", path: ["confirm"] });

export type AccessError = "errShort" | "errMatch" | "errLink" | "errRate";

/** Set a password from an invite / reset link, then sign in. */
export async function setPasswordFromLink(_: unknown, formData: FormData): Promise<{ error?: AccessError }> {
  const lang = asLocale(formData.get("lang"));
  const parsed = passwordSchema.safeParse({ token: formData.get("token"), password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: (parsed.error.issues[0]?.message as AccessError) === "errMatch" ? "errMatch" : parsed.error.issues.some((i) => i.message === "errShort") ? "errShort" : "errLink" };
  if (!(await rateLimit("access-link", 10, 600))) return { error: "errRate" };
  const link = await peekAuthLink(parsed.data.token);
  if (!link || !(await consumeAuthLink(link.id))) return { error: "errLink" };
  await run("UPDATE users SET password_hash = ?, status = 'active' WHERE id = ?", await hashPassword(parsed.data.password), link.user_id);
  await endAllSessions(link.user_id);
  const user = await first<{ id: string; role: Role }>("SELECT id, role FROM users WHERE id = ?", link.user_id);
  if (!user) return { error: "errLink" };
  await startSession(user.id, user.role);
  redirect(home(user.role, lang));
}

const changeSchema = z.object({ current: z.string().min(1).max(200), next: z.string().max(200), confirm: z.string().max(200) });

export type ChangePasswordState = { error?: "errCurrent" | "errShort" | "errMatch" | "errSame" | "errRate"; done?: boolean };

/**
 * Change your own password (any signed-in account). Needs the current password;
 * every other session of the account is signed out, this browser gets a fresh one.
 */
export async function changePassword(_: unknown, formData: FormData): Promise<ChangePasswordState> {
  const session = await requireRole("admin", "coach", "media", "player");
  const parsed = changeSchema.safeParse({ current: formData.get("current"), next: formData.get("next"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: "errCurrent" };
  const { current, next, confirm } = parsed.data;
  if (next.length < 8) return { error: "errShort" };
  if (next !== confirm) return { error: "errMatch" };
  if (!(await rateLimit("change-password", 6, 600, session.user.id))) return { error: "errRate" };
  const row = await first<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE id = ?", session.user.id);
  if (!(await verifyPassword(current, row?.password_hash))) return { error: "errCurrent" };
  if (current === next) return { error: "errSame" };
  await run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(next), session.user.id);
  await endAllSessions(session.user.id);
  await startSession(session.user.id, session.user.role);
  return { done: true };
}
