import { z } from "zod";
import { normalizePhone } from "./phone";

/**
 * Shared schemas — the same rules run in the browser (UX) and on the server (truth).
 * Messages are error *codes* (keys of `validation` in the dictionaries); the UI
 * translates them, so one schema serves both languages.
 */

const phone = z
  .string()
  .trim()
  .min(8, "phone")
  .max(20)
  .regex(/^\+?[0-9\s()-]{8,20}$/, "phone");

/** A phone number that can be normalised (lib/phone.ts) — used as the sign-in identifier. */
const mobile = z.string().trim().max(24).refine((v) => normalizePhone(v) !== null, "phone");

/** Step 1 — the player (who will own the account). */
export const childSchema = z.object({
  childFirstName: z.string().trim().min(2, "childFirstName").max(40),
  childLastName: z.string().trim().min(2, "childLastName").max(40),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "date")
    .refine((d) => {
      const age = (Date.now() - new Date(d).getTime()) / 31_557_600_000;
      return age >= 4.5 && age <= 21;
    }, "age"),
  position: z.string().max(30).optional().or(z.literal("")),
  experience: z.string().max(60).optional().or(z.literal("")),
  medical: z.string().max(500).optional().or(z.literal("")),
});

/** Step 2 — the guardian (contact details; guardians do not sign in). */
export const parentSchema = z.object({
  parentName: z.string().trim().min(3, "parentName").max(80),
  phone: mobile,
  email: z.string().trim().email("email").max(120).optional().or(z.literal("")),
  relationship: z.enum(["Father", "Mother", "Guardian"], { message: "relationship" }),
});

export const programSchema = z.object({ program: z.string().min(1, "program") });
export const slotSchema = z.object({ slot: z.string().min(1, "slot") });

/** Last step — the player's sign-in: their phone number and a password. */
export const accountSchema = z
  .object({
    playerPhone: mobile,
    password: z.string().min(8, "passwordShort").max(200),
    confirm: z.string().max(200),
  })
  .refine((d) => d.password === d.confirm, { message: "passwordMatch", path: ["confirm"] });

export const registrationSchema = childSchema
  .merge(parentSchema)
  .merge(programSchema)
  .extend({
    slot: z.string().max(40).optional().or(z.literal("")),
    playerPhone: mobile,
    password: z.string().min(8, "passwordShort").max(200),
    confirm: z.string().max(200),
    consent: z.literal(true, { message: "consent" }),
    photoConsent: z.boolean(),
    notes: z.string().max(500).optional().or(z.literal("")),
  })
  .refine((d) => d.password === d.confirm, { message: "passwordMatch", path: ["confirm"] });

/**
 * Player account (after the club approved the booking for this phone number).
 * Only what the club needs: name, birth date, position, optional medical notes,
 * the guardian's phone, and the player's own sign-in.
 */
export const signupSchema = z
  .object({
    firstName: childSchema.shape.childFirstName,
    lastName: z.string().trim().min(2, "lastName").max(40),
    dob: childSchema.shape.dob,
    position: z.enum(["Goalkeeper", "Defender", "Midfielder", "Forward"], { message: "positionRequired" }),
    medical: z.string().trim().max(500).optional().or(z.literal("")),
    guardianPhone: mobile,
    playerPhone: mobile,
    password: z.string().min(8, "passwordShort").max(200),
    confirm: z.string().max(200),
  })
  .refine((d) => d.password === d.confirm, { message: "passwordMatch", path: ["confirm"] });

export const contactSchema = z.object({
  name: z.string().trim().min(2, "name").max(80),
  email: z.string().trim().email("email"),
  phone: phone.optional().or(z.literal("")),
  topic: z.enum(["General", "Registration", "Trials", "Partnerships", "Media"]),
  message: z.string().trim().min(10, "message").max(2000),
});

export type FieldErrors = Record<string, string>;

export function flatten(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    // custom messages are codes; anything else (max length, enum…) maps to a generic code
    if (!out[key]) out[key] = /^[a-zA-Z]+$/.test(issue.message) ? issue.message : "invalid";
  }
  return out;
}

/** Turn an error code into display text using a dictionary's `validation` block. */
export function errorText(v: Record<string, string>, code?: string) {
  return code ? (v[code] ?? v.invalid) : undefined;
}

export type ActionResult = { ok: true; reference: string } | { ok: false; errors: FieldErrors };
