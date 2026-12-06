"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { contactSchema, flatten, signupSchema, type ActionResult } from "@/lib/validation";
import { normalizePhone } from "@/lib/phone";
import { hashPassword, newId } from "@/server/crypto";
import { all, batch, first, stmt } from "@/server/db";
import { localePath } from "@/i18n/config";
import { startSession } from "@/services/auth";
import { rateLimit } from "@/server/guard";
import { insertStmt, uniqueSlug } from "@/server/write";
import { currentLocale } from "@/services/locale";

/**
 * Public form endpoints. Validation is authoritative here (never trust the
 * client). Submissions are stored in D1 and appear in Admin → Applications.
 * Each IP may submit a limited number of forms per hour.
 */

function reference(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

const limited = { ok: false as const, errors: { form: "rateLimited" } };

/** The group a birth year belongs to: teams are slugged by birth-year range ("2013-2015"). */
async function teamForYear(year: number) {
  const teams = await all<{ id: string; slug: string; program_id: string | null }>("SELECT id, slug, program_id FROM teams");
  return (
    teams.find((t) => {
      const m = /^(\d{4})-(\d{4})$/.exec(t.slug);
      return m && year >= Number(m[1]) && year <= Number(m[2]);
    }) ?? null
  );
}

/**
 * Player account. Only possible once the club has called the family and approved
 * the booking ("reserve your place") made with this same phone number. Creates the
 * login, the player (placed in their birth-year group), and the guardian contact,
 * marks the booking as registered, and signs the player in.
 */
export async function createPlayerAccount(input: unknown): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const d = parsed.data;
  const playerPhone = normalizePhone(d.playerPhone)!;
  const guardianPhone = normalizePhone(d.guardianPhone)!;
  if (!(await rateLimit("signup", 8, 3600))) return limited;
  if (await first("SELECT 1 FROM users WHERE phone = ?", playerPhone)) return { ok: false, errors: { playerPhone: "phoneTaken" } };
  const lead = await first<{ id: string }>("SELECT id FROM leads WHERE phone = ? AND status = 'approved' ORDER BY created_at LIMIT 1", playerPhone);
  if (!lead) return { ok: false, errors: { playerPhone: "notApproved" } };

  const locale = await currentLocale();
  const one = (v: string) => JSON.stringify({ [locale]: v });
  const team = await teamForYear(Number(d.dob.slice(0, 4)));
  const userId = newId("us");
  const playerId = newId("pl");
  const today = new Date().toISOString().slice(0, 10);
  const guardian = await first<{ id: string }>("SELECT id FROM parents WHERE phone = ?", guardianPhone);
  const guardianId = guardian?.id ?? newId("pa");
  const coaches = team ? await all<{ coach_id: string }>("SELECT coach_id FROM coach_teams WHERE team_id = ? ORDER BY role = 'head' DESC", team.id) : [];
  const name = `${d.firstName} ${d.lastName}`;
  try {
    await batch([
      insertStmt("users", { id: userId, role: "player", phone: playerPhone, password_hash: await hashPassword(d.password), name_i18n: one(name), status: "active" }),
      insertStmt("players", {
        id: playerId,
        slug: await uniqueSlug("players", name, playerId),
        first_name_i18n: one(d.firstName),
        last_name_i18n: one(d.lastName),
        dob: d.dob,
        position: d.position,
        team_id: team?.id ?? null,
        program_id: team?.program_id ?? null,
        status: "active",
        medical_notes: d.medical || null,
        joined_at: today,
        user_id: userId,
      }),
      ...(guardian ? [] : [insertStmt("parents", { id: guardianId, name: locale === "ar" ? `ولي أمر ${d.firstName}` : `${d.firstName}'s guardian`, phone: guardianPhone, relationship: "Guardian", joined_at: today })]),
      insertStmt("parent_players", { parent_id: guardianId, player_id: playerId }),
      ...coaches.map((c, i) => insertStmt("player_coaches", { player_id: playerId, coach_id: c.coach_id, sort_order: i })),
      // the booking is used up: a second account can't be made from it
      stmt("UPDATE leads SET status = 'registered', player_id = ? WHERE id = ? AND status = 'approved'", playerId, lead.id),
    ]);
  } catch {
    // UNIQUE(phone) lost a race with a parallel sign-up
    return { ok: false, errors: { playerPhone: "phoneTaken" } };
  }
  await startSession(userId, "player");
  redirect(localePath(locale, "/portal"));
}

export async function submitContact(input: unknown): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  if (!(await rateLimit("form", 6, 3600))) return limited;
  const ref = reference("MSG");
  const d = parsed.data;
  await (await insertStmt("contact_messages", { id: ref, name: d.name, email: d.email, phone: d.phone || null, topic: d.topic, message: d.message })).run();
  return { ok: true, reference: ref };
}

const leadSchema = z.object({
  name: z.string().trim().min(3, "name").max(80),
  birthYear: z.coerce.number().int().min(1990).max(new Date().getFullYear()).optional().or(z.literal("")),
  phone: z.string().trim().max(24).refine((v) => normalizePhone(v) !== null, "phone"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

/**
 * The quick "reserve your place" form: just enough to call the family back.
 * No account is created; the club follows up and guides them through registration.
 */
export async function submitLead(input: unknown): Promise<ActionResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  if (!(await rateLimit("form", 6, 3600))) return limited;
  const d = parsed.data;
  const ref = reference("JN");
  await (
    await insertStmt("leads", {
      id: ref,
      name: d.name,
      birth_year: d.birthYear || null,
      phone: normalizePhone(d.phone)!,
      note: d.note || null,
      locale: await currentLocale(),
    })
  ).run();
  return { ok: true, reference: ref };
}
