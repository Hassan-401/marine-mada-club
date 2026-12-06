"use server";

import { z } from "zod";
import { readSession } from "@/services/auth";
import { env, run } from "@/server/db";
import { newId } from "@/server/crypto";
import { rateLimit } from "@/server/guard";
import { isPushEndpoint, pushToUsers, vapidFrom } from "@/server/push";
import { dictionaries } from "@/i18n/dictionaries";

/** Web Push subscriptions for the signed-in user (one per device / browser). */
const b64 = z.string().regex(/^[A-Za-z0-9_-]+={0,2}$/);
const subSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  keys: z.object({ p256dh: b64.min(80).max(100), auth: b64.min(16).max(30) }),
});

export async function savePushSubscription(input: unknown, locale: string): Promise<{ ok: boolean }> {
  const session = await readSession();
  const parsed = subSchema.safeParse(input);
  if (!session || !parsed.success) return { ok: false };
  const { endpoint, keys } = parsed.data;
  await run(
    `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, locale) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, locale = excluded.locale`,
    newId("ps"),
    session.user.id,
    endpoint,
    keys.p256dh,
    keys.auth,
    locale === "en" ? "en" : "ar",
  );
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<{ ok: boolean }> {
  const session = await readSession();
  if (!session || typeof endpoint !== "string") return { ok: false };
  await run("DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?", endpoint, session.user.id);
  return { ok: true };
}

/** "Send me a test" — confirms notifications reach this account's devices. */
export async function sendTestPush(): Promise<{ ok: boolean; sent: number }> {
  const session = await readSession();
  if (!session || !(await rateLimit("push-test", 5, 600, session.user.id))) return { ok: false, sent: 0 };
  const e = await env();
  const res = await pushToUsers(e.DB, vapidFrom(e), [session.user.id], (l) => {
    const P = dictionaries[l].portal.push;
    return { title: P.testTitle, body: P.testBody, url: l === "ar" ? "/portal" : "/en/portal", tag: "test", lang: l, dir: l === "ar" ? "rtl" : "ltr" };
  });
  return { ok: res.sent > 0, sent: res.sent };
}
