"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/i18n/Link";
import type { FinanceData, FinanceRow } from "@/services/finance";
import type { ExpenseCategory, PaymentMethod } from "@/types/domain";
import { addExpense, deleteExpense, deletePayment, recordPayment, setPlayerFee } from "@/app/actions/finance";
import { Card } from "@/components/dashboard/ui";
import { DataTable, StatusPill } from "@/components/dashboard/DataTable";
import { Drawer } from "@/components/dashboard/Drawer";
import { useToast } from "@/components/dashboard/Toast";
import { IncomeChart } from "@/components/charts/IncomeChart";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { errorText } from "@/lib/validation";
import { fmt, fmtDate, today } from "@/lib/time";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";

const METHODS: PaymentMethod[] = ["cash", "instapay", "wallet", "bank"];
const CATEGORIES: ExpenseCategory[] = ["salaries", "pitch", "equipment", "transport", "tournaments", "marketing", "utilities", "other"];
const shift = (m: string, by: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

const receiptHref = (paymentId: string) => `/admin/finance/receipt/${paymentId}`;

/** Admin finance dashboard: subscriptions, payments, expenses and the monthly result. */
export function FinanceBoard({ data }: { data: FinanceData }) {
  const t = useDict();
  const F = t.admin.finance;
  const locale = useLocale();
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [player, setPlayer] = useState<FinanceRow | null>(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; name: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const money = (n: number) => `${Math.round(n).toLocaleString("en")} ${F.currency}`;
  const monthLong = (m: string) => fmt(`${m}-15`, { month: "long", year: "numeric" }, locale);
  const monthShort = (m: string) => fmt(`${m}-15`, { month: "short" }, locale);
  const m = data.month;
  const k = data.kpi;
  const pct = k.expected ? Math.round((k.collected / k.expected) * 100) : 0;
  const err = (key: string) => errorText(t.validation, errors[key]) ?? (errors[key] ? F.invalidAmount : undefined);

  const run = (fn: () => Promise<{ ok: boolean; errors?: Record<string, string>; error?: string }>, success: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) {
        setErrors(res.errors ?? {});
        toast({ tone: "error", title: t.dash.errors.couldNotUpdate });
        return;
      }
      setErrors({});
      toast({ tone: "success", title: success });
      after?.();
      router.refresh();
    });

  const kpis = [
    { label: F.expected, value: money(k.expected), sub: k.unset ? tf(F.unsetN, { n: k.unset }) : tf(F.playersN, { n: k.players }), tone: k.unset ? ("bad" as const) : undefined },
    { label: F.collected, value: money(k.collected), sub: tf(F.collectedSub, { p: pct }), tone: "good" as const },
    { label: F.outstanding, value: money(k.outstanding), sub: tf(F.outstandingSub, { n: k.unpaid }), tone: k.outstanding ? ("bad" as const) : undefined },
    { label: F.spent, value: money(k.spent), sub: tf(F.entriesN, { n: data.expenses.length }) },
    { label: F.net, value: money(k.net), sub: monthLong(m), tone: k.net >= 0 ? ("good" as const) : ("bad" as const) },
    { label: tf(F.ytd, { year: m.slice(0, 4) }), value: money(k.ytdIncome - k.ytdExpenses), sub: tf(F.ytdSub, { i: money(k.ytdIncome), e: money(k.ytdExpenses) }) },
  ];

  const history = player ? data.history.filter((h) => h.playerId === player.id) : [];
  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.amount));

  return (
    <>
      {/* Month switcher */}
      <div data-dash className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={`/admin/finance?m=${shift(m, -1)}`} className="grid h-10 w-10 place-items-center border border-fg/15 hover:border-fg/40" aria-label={F.prev}>
            <Icon name="chevronLeft" size={16} />
          </Link>
          <p className="min-w-40 text-center font-wide text-sm">{monthLong(m)}</p>
          {m < data.current ? (
            <Link href={`/admin/finance?m=${shift(m, 1)}`} className="grid h-10 w-10 place-items-center border border-fg/15 hover:border-fg/40" aria-label={F.next}>
              <Icon name="chevronRight" size={16} />
            </Link>
          ) : (
            <span className="h-10 w-10" />
          )}
        </div>
        <Button size="sm" iconLeft="plus" icon={null} onClick={() => (setErrors({}), setExpenseOpen(true))}>
          {F.addExpense}
        </Button>
      </div>

      {/* KPIs */}
      <div data-dash className="grid grid-cols-2 gap-px border border-fg/10 bg-fg/10 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((x) => (
          <div key={x.label} className="flex flex-col bg-paper-900 p-4">
            <p className="text-xs font-medium text-mute">{x.label}</p>
            <p className="mt-2 font-display text-2xl leading-tight" dir="ltr">
              {x.value}
            </p>
            <p className={cn("mt-auto pt-2 text-xs", x.tone === "good" ? "text-present" : x.tone === "bad" ? "text-absent" : "text-mute")}>{x.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Card title={F.chart} icon="chart" className="xl:col-span-8">
          <IncomeChart data={data.series} active={m} labels={{ income: F.income, expenses: F.expenses, net: F.netShort }} monthLabel={monthShort} money={money} />
        </Card>
        <Card title={F.byCategory} icon="receipt" className="xl:col-span-4">
          {data.byCategory.length ? (
            <ul className="flex flex-col gap-3">
              {data.byCategory.map((c) => (
                <li key={c.category}>
                  <div className="flex justify-between text-sm">
                    <span>{F.categories[c.category]}</span>
                    <span className="font-mono text-xs text-fg-dim">{money(c.amount)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 bg-fg/[0.06]">
                    <div className="h-full rounded-e-sm" style={{ width: `${(c.amount / maxCat) * 100}%`, background: "#9a1d33" }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mute">{F.noExpenses}</p>
          )}
        </Card>
      </div>

      {/* Subscriptions */}
      <div className="mt-4" data-dash>
        {receipt && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-present/30 bg-present/10 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <Icon name="check" size={15} className="text-present" />
              {tf(F.recordedFor, { name: receipt.name })}
            </span>
            <span className="flex items-center gap-2">
              <Link href={receiptHref(receipt.id)} target="_blank" className="inline-flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-paper-950 hover:brightness-95">
                <Icon name="receipt" size={14} /> {F.viewReceipt}
              </Link>
              <button type="button" onClick={() => setReceipt(null)} className="grid h-9 w-9 place-items-center text-mute hover:text-fg" aria-label={t.dash.dismiss}>
                <Icon name="close" size={14} />
              </button>
            </span>
          </div>
        )}
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-fg-dim">
          <Icon name="wallet" size={15} className="text-accent" /> {tf(F.subs, { month: monthLong(m) })}
        </h2>
        <DataTable
          rows={data.rows}
          search={(r) => `${r.name} ${r.team} ${r.program}`}
          filters={[{ key: "status", label: F.status, options: (["paid", "partial", "unpaid", "unset"] as const).map((s) => ({ value: s, label: F.statuses[s] })), test: (r, v) => r.status === v }]}
          onRowClick={(r) => (setErrors({}), setPlayer(r))}
          columns={[
            {
              key: "name",
              header: F.player,
              primary: true,
              sort: (r) => r.name,
              cell: (r) => (
                <span>
                  <span className="block">{r.name}</span>
                  <span className="block text-xs text-mute">
                    {r.team} · {r.program}
                    {r.inactive ? ` · ${F.inactive}` : ""}
                  </span>
                </span>
              ),
            },
            {
              key: "fee",
              header: F.fee,
              sort: (r) => r.fee,
              cell: (r) => (
                <span className="font-mono text-xs">
                  {money(r.fee)}
                  {r.custom && <span className="ms-1.5 bg-accent/15 px-1 py-0.5 font-sans text-[10px] text-accent">{F.custom}</span>}
                </span>
              ),
            },
            { key: "paid", header: F.paid, sort: (r) => r.paid, cell: (r) => <span className="font-mono text-xs">{money(r.paid)}</span> },
            { key: "status", header: F.status, sort: (r) => ["unset", "unpaid", "partial", "paid"].indexOf(r.status), cell: (r) => <StatusPill status={r.status === "unset" ? "invited" : r.status} label={F.statuses[r.status]} /> },
          ]}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <Card title={tf(F.paymentsTitle, { n: data.payments.length })} icon="check" className="xl:col-span-5" bodyClassName="p-0">
          {data.payments.length ? (
            <ul className="max-h-96 divide-y divide-fg/[0.06] overflow-y-auto">
              {data.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate">{p.name}</span>
                    <span className="block text-xs text-mute">
                      {fmtDate(p.paidOn, locale)} · {F.methods[p.method]}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-xs">{money(p.amount)}</span>
                    <Link href={receiptHref(p.id)} target="_blank" className="grid h-8 w-8 place-items-center text-mute hover:text-fg" aria-label={F.receipt} title={F.receipt}>
                      <Icon name="receipt" size={14} />
                    </Link>
                    <button type="button" disabled={pending} onClick={() => confirm(F.confirmDelete) && run(() => deletePayment(p.id), F.paymentDeleted)} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={F.delete}>
                      <Icon name="trash" size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-mute">{F.noPayments}</p>
          )}
        </Card>
        <Card title={F.expensesTitle} icon="receipt" className="xl:col-span-4" bodyClassName="p-0">
          {data.expenses.length ? (
            <ul className="max-h-96 divide-y divide-fg/[0.06] overflow-y-auto">
              {data.expenses.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate">{e.description || F.categories[e.category]}</span>
                    <span className="block text-xs text-mute">
                      {fmtDate(e.date, locale)} · {F.categories[e.category]}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-xs">{money(e.amount)}</span>
                    <button type="button" disabled={pending} onClick={() => confirm(F.confirmDelete) && run(() => deleteExpense(e.id), F.expenseDeleted)} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={F.delete}>
                      <Icon name="trash" size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-mute">{F.noExpenses}</p>
          )}
        </Card>
        <Card title={F.byProgram} icon="grid" className="xl:col-span-3">
          <ul className="flex flex-col divide-y divide-fg/[0.06] text-sm">
            {data.byProgram.map((g) => (
              <li key={g.name} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex justify-between gap-3">
                  <span>{g.name}</span>
                  <span className="font-mono text-xs text-fg-dim">{money(g.collected)}</span>
                </div>
                <p className="mt-0.5 text-xs text-mute">
                  {tf(F.playersN, { n: g.players })} · {tf(F.ofExpected, { v: money(g.expected) })}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Player: fee + record a payment + history */}
      <Drawer open={!!player} onClose={() => setPlayer(null)} title={player?.name ?? ""} subtitle={player ? `${player.team} · ${player.program}` : ""}>
        {player && <PlayerPanel key={player.id} row={player} month={m} history={history} money={money} monthLong={monthLong} pending={pending} err={err} run={run} close={() => setPlayer(null)} onRecorded={(id) => setReceipt({ id, name: player.name })} />}
      </Drawer>

      {/* New expense */}
      <Drawer open={expenseOpen} onClose={() => setExpenseOpen(false)} title={F.addExpense}>
        <form
          className="grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(() => addExpense(Object.fromEntries(f)), F.expenseSaved, () => setExpenseOpen(false));
          }}
        >
          <Field id="ex-date" label={F.date} required error={err("date")}>
            <Input id="ex-date" name="date" type="date" defaultValue={m === data.current ? today() : `${m}-01`} required />
          </Field>
          <Field id="ex-amount" label={tf(F.amount, { c: F.currency })} required error={err("amount")}>
            <Input id="ex-amount" name="amount" type="number" min={1} inputMode="numeric" dir="ltr" required />
          </Field>
          <Field id="ex-cat" label={F.category} required className="sm:col-span-2">
            <Select id="ex-cat" name="category" defaultValue="equipment">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {F.categories[c]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="ex-desc" label={F.description} className="sm:col-span-2">
            <Input id="ex-desc" name="description" maxLength={200} />
          </Field>
          <Button type="submit" disabled={pending} className="sm:col-span-2" iconLeft="check" icon={null}>
            {F.save}
          </Button>
        </form>
      </Drawer>
    </>
  );
}

function PlayerPanel({
  row,
  month,
  history,
  money,
  monthLong,
  pending,
  err,
  run,
  close,
  onRecorded,
}: {
  row: FinanceRow;
  month: string;
  history: FinanceData["history"];
  money: (n: number) => string;
  monthLong: (m: string) => string;
  pending: boolean;
  err: (k: string) => string | undefined;
  run: (fn: () => Promise<{ ok: boolean; errors?: Record<string, string>; error?: string }>, success: string, after?: () => void) => void;
  close: () => void;
  onRecorded: (paymentId: string) => void;
}) {
  const t = useDict();
  const F = t.admin.finance;
  const locale = useLocale();
  const [fee, setFee] = useState(row.custom ? String(row.fee) : "");
  const remaining = Math.max(0, row.fee - row.paid);

  return (
    <div className="flex flex-col gap-8">
      <dl className="grid grid-cols-3 gap-px border border-fg/10 bg-fg/10 text-center">
        {[
          [F.fee, money(row.fee)],
          [F.paid, money(row.paid)],
          [F.remaining, money(remaining)],
        ].map(([k, v]) => (
          <div key={k} className="bg-paper-900 p-3">
            <dt className="text-xs text-mute">{k}</dt>
            <dd className="mt-1 font-mono text-sm" dir="ltr">
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <form
        className="grid gap-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          run(
            async () => {
              const res = await recordPayment({ ...f, playerId: row.id });
              if (res.ok) onRecorded(res.id);
              return res;
            },
            F.paymentSaved,
            close,
          );
        }}
      >
        <p className="eyebrow sm:col-span-2">{tf(F.recordFor, { month: monthLong(month) })}</p>
        <input type="hidden" name="month" value={month} />
        <Field id="pay-amount" label={tf(F.amount, { c: F.currency })} required error={err("amount")}>
          <Input id="pay-amount" name="amount" type="number" min={1} inputMode="numeric" dir="ltr" defaultValue={remaining || row.fee} required />
        </Field>
        <Field id="pay-method" label={F.method} required>
          <Select id="pay-method" name="method" defaultValue="cash">
            {METHODS.map((x) => (
              <option key={x} value={x}>
                {F.methods[x]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="pay-date" label={F.paidOn} required error={err("paidOn")}>
          <Input id="pay-date" name="paidOn" type="date" defaultValue={today()} required />
        </Field>
        <Field id="pay-note" label={F.note}>
          <Input id="pay-note" name="note" maxLength={200} />
        </Field>
        <Button type="submit" disabled={pending} className="sm:col-span-2" iconLeft="check" icon={null}>
          {F.recordPayment}
        </Button>
      </form>

      <div className="border-t border-fg/10 pt-6">
        <p className="eyebrow mb-3">{F.feeTitle}</p>
        <div className="flex flex-wrap items-end gap-2">
          <Field id="fee" label={tf(F.feeHint, { fee: money(row.programFee) })} className="min-w-48 flex-1" error={err("fee")}>
            <Input id="fee" type="number" min={1} inputMode="numeric" dir="ltr" value={fee} placeholder={String(row.programFee)} onChange={(e) => setFee(e.target.value)} />
          </Field>
          <Button size="sm" variant="outline" disabled={pending} icon={null} onClick={() => run(() => setPlayerFee(row.id, fee ? Number(fee) : null), F.feeSaved, close)}>
            {F.saveFee}
          </Button>
        </div>
      </div>

      <div className="border-t border-fg/10 pt-6">
        <p className="eyebrow mb-3">{F.history}</p>
        {history.length ? (
          <ul className="flex flex-col divide-y divide-fg/[0.06] text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {monthLong(h.month)}
                  <span className="block text-xs text-mute">
                    {fmtDate(h.paidOn, locale)} · {F.methods[h.method]}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="font-mono text-xs">{money(h.amount)}</span>
                  <Link href={receiptHref(h.id)} target="_blank" className="grid h-8 w-8 place-items-center text-mute hover:text-fg" aria-label={F.receipt} title={F.receipt}>
                    <Icon name="receipt" size={14} />
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mute">{F.noHistory}</p>
        )}
      </div>
    </div>
  );
}
