import "server-only";
import { today } from "@/lib/time";
import type { ExpenseCategory } from "@/types/domain";
import * as repo from "@/server/repo";
import { currentLocale } from "./locale";
import { requireRole } from "./auth";

/**
 * Academy finances (admin only). Bookkeeping, not payments: the office records
 * subscription payments received (cash, InstaPay, wallets, bank) and expenses.
 * A player's monthly fee is their own override, else their program's fee.
 */

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function shiftMonth(m: string, by: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export type FinanceRow = {
  id: string;
  slug: string;
  name: string;
  team: string;
  program: string;
  fee: number;
  programFee: number;
  custom: boolean;
  paid: number;
  status: "paid" | "partial" | "unpaid" | "unset";
  inactive: boolean;
};

export async function financeOverview(month?: string) {
  await requireRole("admin");
  const l = await currentLocale();
  const current = today().slice(0, 7);
  const m = month && MONTH_RE.test(month) ? month : current;
  const from = shiftMonth(m, -11);

  const [players, teams, programs, payments, expenses] = await Promise.all([
    repo.players(l),
    repo.teams(l),
    repo.programs(l),
    repo.payments({ from, to: m }),
    repo.expenses({ from: `${from}-01`, to: `${m}-31` }),
  ]);

  const paidBy = new Map<string, number>();
  for (const p of payments) if (p.month === m) paidBy.set(p.playerId, (paidBy.get(p.playerId) ?? 0) + p.amount);

  // Players who had joined by the end of the month; inactive players only if they paid something.
  const rows: FinanceRow[] = players
    .filter((p) => p.joinedAt.slice(0, 7) <= m && (p.status !== "inactive" || paidBy.has(p.id)))
    .map((p) => {
      const program = programs.find((g) => g.id === p.programId);
      const programFee = program?.monthlyFee ?? 0;
      const fee = p.monthlyFee ?? programFee;
      const paid = paidBy.get(p.id) ?? 0;
      return {
        id: p.id,
        slug: p.slug,
        name: `${p.firstName} ${p.lastName}`,
        team: teams.find((t) => t.id === p.teamId)?.ageGroup ?? "—",
        program: program?.name ?? "—",
        fee,
        programFee,
        custom: p.monthlyFee !== undefined,
        paid,
        // no fee set yet (the owner sets each player's fee) → "unset", not "unpaid"
        status: fee <= 0 ? "unset" : paid >= fee ? "paid" : paid > 0 ? "partial" : "unpaid",
        inactive: p.status === "inactive",
      };
    });

  const billable = rows.filter((r) => !r.inactive);
  const expected = billable.reduce((s, r) => s + r.fee, 0);
  const collected = payments.filter((p) => p.month === m).reduce((s, p) => s + p.amount, 0);
  const outstanding = billable.reduce((s, r) => s + Math.max(0, r.fee - r.paid), 0);
  const monthExpenses = expenses.filter((e) => e.date.startsWith(m));
  const spent = monthExpenses.reduce((s, e) => s + e.amount, 0);

  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(from, i));
  const series = months.map((mo) => ({
    month: mo,
    income: payments.filter((p) => p.month === mo).reduce((s, p) => s + p.amount, 0),
    expenses: expenses.filter((e) => e.date.startsWith(mo)).reduce((s, e) => s + e.amount, 0),
  }));
  const ytd = series.filter((x) => x.month.slice(0, 4) === m.slice(0, 4));

  const byCategory = new Map<ExpenseCategory, number>();
  for (const e of monthExpenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);

  const byProgram = programs.map((g) => {
    const rs = billable.filter((r) => r.program === g.name);
    return { name: g.name, players: rs.length, fee: g.monthlyFee, expected: rs.reduce((s, r) => s + r.fee, 0), collected: rs.reduce((s, r) => s + r.paid, 0) };
  });

  const names = new Map(players.map((p) => [p.id, `${p.firstName} ${p.lastName}`]));
  return {
    month: m,
    current,
    currency: programs[0]?.currency ?? "EGP",
    rows,
    kpi: {
      expected,
      collected,
      outstanding,
      unpaid: billable.filter((r) => r.status === "unpaid" || r.status === "partial").length,
      unset: billable.filter((r) => r.status === "unset").length,
      players: billable.length,
      spent,
      net: collected - spent,
      ytdIncome: ytd.reduce((s, x) => s + x.income, 0),
      ytdExpenses: ytd.reduce((s, x) => s + x.expenses, 0),
    },
    series,
    byCategory: [...byCategory.entries()].sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount })),
    byProgram,
    payments: payments.filter((p) => p.month === m).map((p) => ({ ...p, name: names.get(p.playerId) ?? "—" })),
    history: payments.map((p) => ({ id: p.id, playerId: p.playerId, month: p.month, amount: p.amount, paidOn: p.paidOn, method: p.method })),
    expenses: monthExpenses,
  };
}

export type FinanceData = Awaited<ReturnType<typeof financeOverview>>;
