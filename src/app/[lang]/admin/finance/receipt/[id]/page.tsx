import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/services/auth";
import { first } from "@/server/db";
import { picker } from "@/server/i18n";
import { Crest } from "@/components/ui/Logo";
import { PrintButton } from "@/components/admin/PrintButton";
import { site } from "@/lib/site";
import { fmt, fmtDate } from "@/lib/time";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.receipt.title };
}

type Row = {
  id: string; month: string; amount: number; paid_on: string; method: "cash" | "instapay" | "wallet" | "bank"; note: string | null; created_at: string;
  first_name_i18n: string; last_name_i18n: string; team_i18n: string | null; recorder_i18n: string | null;
};

/** A printable receipt for one subscription payment (print, or "Save as PDF" from the print dialog). */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ locale, t }, , { id }] = await Promise.all([getI18n(), requireRole("admin"), params]);
  const r = await first<Row>(
    `SELECT py.*, p.first_name_i18n, p.last_name_i18n, tm.name_i18n team_i18n, u.name_i18n recorder_i18n
     FROM payments py JOIN players p ON p.id = py.player_id
     LEFT JOIN teams tm ON tm.id = p.team_id LEFT JOIN users u ON u.id = py.recorded_by
     WHERE py.id = ?`,
    id,
  );
  if (!r) notFound();
  const p = picker(locale);
  const R = t.admin.receipt;
  const F = t.admin.finance;
  const number = r.id.replace(/^py_?/, "").toUpperCase();
  const rows: [string, string][] = [
    [R.player, `${p.req(r.first_name_i18n)} ${p.req(r.last_name_i18n)}`],
    ...(r.team_i18n ? [[R.group, p.req(r.team_i18n)] as [string, string]] : []),
    [R.forMonth, fmt(`${r.month}-15`, { month: "long", year: "numeric" }, locale)],
    [R.method, F.methods[r.method]],
    [R.paidOn, fmtDate(r.paid_on, locale)],
    ...(r.note ? [[R.note, r.note] as [string, string]] : []),
    ...(r.recorder_i18n ? [[R.receivedBy, p.req(r.recorder_i18n)] as [string, string]] : []),
  ];

  return (
    <div className="mx-auto max-w-2xl">
      {/* print only the receipt, without the dashboard around it */}
      <style>{`@media print { @page { size: A5; margin: 12mm } body * { visibility: hidden !important } .receipt, .receipt * { visibility: visible !important } .receipt { position: absolute; inset: 0; border: 0 !important; box-shadow: none !important } .no-print { display: none !important } }`}</style>
      <div className="no-print mb-4 flex justify-end">
        <PrintButton label={R.print} />
      </div>
      <article className="receipt border border-fg/10 bg-white p-8 text-[#1b1416] sm:p-10">
        <header className="flex items-start justify-between gap-6 border-b-2 border-[#6b1424] pb-6">
          <div className="flex items-center gap-4">
            <Crest className="h-20 w-auto" sizes="80px" />
            <div>
              <p className="font-display text-xl text-[#6b1424]">{t.brand.fullName}</p>
              <p className="mt-1 text-xs text-[#5c5357]" dir="ltr">
                {site.contact.phone} · {site.contact.email}
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="font-display text-2xl">{R.title}</p>
            <p className="mt-1 font-mono text-xs text-[#5c5357]" dir="ltr">
              #{number}
            </p>
            <p className="mt-0.5 text-xs text-[#5c5357]">{fmtDate(r.created_at.slice(0, 10), locale)}</p>
          </div>
        </header>

        <dl className="mt-6 divide-y divide-[#e7e1e3]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3 text-sm">
              <dt className="text-[#5c5357]">{k}</dt>
              <dd className="text-end font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex items-center justify-between rounded-lg bg-[#6b1424] px-5 py-4 text-white">
          <span className="text-sm">{R.amount}</span>
          <span className="font-display text-2xl" dir="ltr">
            {Math.round(r.amount).toLocaleString("en")} {F.currency}
          </span>
        </div>

        <footer className="mt-10 flex items-end justify-between gap-6 text-xs text-[#5c5357]">
          <p className="max-w-[60%] leading-relaxed">{R.thanks}</p>
          <div className="w-40 text-center">
            <div className="border-b border-[#5c5357] pb-8" />
            <p className="mt-1.5">{R.signature}</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
