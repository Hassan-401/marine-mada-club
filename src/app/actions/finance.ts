"use server";

import { z } from "zod";
import { requireRole } from "@/services/auth";
import { flatten, type FieldErrors } from "@/lib/validation";
import { batch, first, stmt } from "@/server/db";
import { newId } from "@/server/crypto";
import { auditStmt } from "@/server/guard";
import { insertStmt } from "@/server/write";

/** Finance bookkeeping — admin only, every write audited. Amounts are whole EGP. */
type Result = { ok: true; id: string } | { ok: false; errors?: FieldErrors; error?: string };

const amount = z.coerce.number({ message: "amount" }).int("amount").min(1, "amount").max(1_000_000, "amount");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date");

const paymentSchema = z.object({
  playerId: z.string().min(3).max(40),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month"),
  amount,
  paidOn: date,
  method: z.enum(["cash", "instapay", "wallet", "bank"]),
  note: z.string().trim().max(200).optional().or(z.literal("")),
});

export async function recordPayment(input: unknown): Promise<Result> {
  const session = await requireRole("admin");
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const d = parsed.data;
  if (!(await first("SELECT 1 FROM players WHERE id = ?", d.playerId))) return { ok: false, error: "notFound" };
  const id = newId("py");
  await batch([
    insertStmt("payments", { id, player_id: d.playerId, month: d.month, amount: d.amount, paid_on: d.paidOn, method: d.method, note: d.note || null, recorded_by: session.user.id }),
    auditStmt(session.user.id, "create", "payment", id, { playerId: d.playerId, month: d.month, amount: d.amount }),
  ]);
  return { ok: true, id };
}

export async function deletePayment(id: string): Promise<Result> {
  const session = await requireRole("admin");
  const row = await first<{ amount: number; player_id: string; month: string }>("SELECT amount, player_id, month FROM payments WHERE id = ?", id);
  if (!row) return { ok: false, error: "notFound" };
  await batch([stmt("DELETE FROM payments WHERE id = ?", id), auditStmt(session.user.id, "delete", "payment", id, row)]);
  return { ok: true, id };
}

/** A player's own monthly fee (sibling discount, scholarship…). `null` → back to the program's fee. */
export async function setPlayerFee(playerId: string, fee: number | null): Promise<Result> {
  const session = await requireRole("admin");
  const parsed = z.union([z.null(), amount]).safeParse(fee);
  if (!parsed.success) return { ok: false, errors: { fee: "amount" } };
  if (!(await first("SELECT 1 FROM players WHERE id = ?", playerId))) return { ok: false, error: "notFound" };
  await batch([
    stmt("UPDATE players SET monthly_fee = ? WHERE id = ?", parsed.data, playerId),
    auditStmt(session.user.id, "fee", "player", playerId, { fee: parsed.data }),
  ]);
  return { ok: true, id: playerId };
}

const expenseSchema = z.object({
  date,
  category: z.enum(["salaries", "pitch", "equipment", "transport", "tournaments", "marketing", "utilities", "other"], { message: "category" }),
  amount,
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

export async function addExpense(input: unknown): Promise<Result> {
  const session = await requireRole("admin");
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error) };
  const d = parsed.data;
  const id = newId("ex");
  await batch([
    insertStmt("expenses", { id, date: d.date, category: d.category, amount: d.amount, description: d.description || null, recorded_by: session.user.id }),
    auditStmt(session.user.id, "create", "expense", id, { category: d.category, amount: d.amount }),
  ]);
  return { ok: true, id };
}

export async function deleteExpense(id: string): Promise<Result> {
  const session = await requireRole("admin");
  const row = await first<{ amount: number; category: string; date: string }>("SELECT amount, category, date FROM expenses WHERE id = ?", id);
  if (!row) return { ok: false, error: "notFound" };
  await batch([stmt("DELETE FROM expenses WHERE id = ?", id), auditStmt(session.user.id, "delete", "expense", id, row)]);
  return { ok: true, id };
}
