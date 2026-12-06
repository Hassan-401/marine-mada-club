"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  className?: string;
  /** shown as the card title on mobile */
  primary?: boolean;
  hideOnMobile?: boolean;
};

export type Filter<T> = { key: string; label: string; options: { value: string; label: string }[]; test: (row: T, value: string) => boolean };

/**
 * Responsive data table. ≥768px: sortable table with sticky header.
 * <768px: each row becomes a card (primary column as the title).
 */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  search,
  filters = [],
  actions,
  onRowClick,
  empty,
  toolbar,
}: {
  rows: T[];
  columns: Column<T>[];
  search?: (row: T) => string;
  filters?: Filter<T>[];
  actions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  empty?: string;
  toolbar?: ReactNode;
}) {
  const t = useDict();
  const [q, setQ] = useState("");
  const [fv, setFv] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const PER = 12;

  const filtered = useMemo(() => {
    let r = rows;
    if (q && search) r = r.filter((row) => search(row).toLowerCase().includes(q.toLowerCase()));
    for (const f of filters) if (fv[f.key]) r = r.filter((row) => f.test(row, fv[f.key]));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort) r = [...r].sort((a, b) => (col.sort!(a) > col.sort!(b) ? 1 : -1) * sort.dir);
    }
    return r;
  }, [rows, q, fv, sort, columns, filters, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const shown = filtered.slice(page * PER, page * PER + PER);
  const primary = columns.find((c) => c.primary) ?? columns[0];

  return (
    <div data-dash className="border border-fg/10 bg-paper-900">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-fg/10 p-3 sm:flex-row sm:items-center">
        {search && (
          <label className="relative flex-1">
            <span className="sr-only">{t.dash.search}</span>
            <Icon name="search" size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-mute" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              placeholder={t.dash.searchPlaceholder}
              className="h-10 w-full border border-fg/10 bg-paper-950 ps-9 pe-3 text-sm placeholder:text-faint focus:border-accent focus:outline-none"
            />
          </label>
        )}
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {filters.map((f) => (
            <label key={f.key} className="relative shrink-0">
              <span className="sr-only">{f.label}</span>
              <select
                value={fv[f.key] ?? ""}
                onChange={(e) => {
                  setFv((s) => ({ ...s, [f.key]: e.target.value }));
                  setPage(0);
                }}
                className="h-10 appearance-none border border-fg/10 bg-paper-950 ps-3 pe-8 text-xs font-medium focus:border-accent focus:outline-none"
              >
                <option value="">{tf(t.dash.filterAll, { label: f.label })}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <Icon name="chevronDown" size={14} className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-mute" />
            </label>
          ))}
          {toolbar}
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="border-b border-fg/10">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("whitespace-nowrap px-4 py-3 text-start font-mono text-xs font-normal uppercase tracking-[0.06em] text-mute", c.className)}>
                  {c.sort ? (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-fg" onClick={() => setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 }))} aria-label={tf(t.dash.sortBy, { col: c.header })}>
                      {c.header}
                      <Icon name="chevronDown" size={12} className={cn("transition-transform", sort?.key === c.key ? (sort.dir === 1 ? "rotate-180 text-accent" : "text-accent") : "opacity-30")} />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
              {actions && <th className="w-px px-4 py-3" aria-label={t.dash.actions} />}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.id} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn("border-b border-fg/[0.05] transition-colors last:border-0", onRowClick && "cursor-pointer hover:bg-fg/[0.025]")}>
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-1">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="flex flex-col divide-y divide-fg/[0.06] md:hidden">
        {shown.map((row) => (
          <li key={row.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <button type="button" className="min-w-0 flex-1 text-start" onClick={onRowClick ? () => onRowClick(row) : undefined} disabled={!onRowClick}>
                {primary.cell(row)}
              </button>
              {actions && <div className="flex shrink-0 gap-1">{actions(row)}</div>}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
              {columns
                .filter((c) => c !== primary && !c.hideOnMobile)
                .map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-xs font-medium text-mute">{c.header}</dt>
                    <dd className="truncate text-sm">{c.cell(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>

      {shown.length === 0 && <p className="p-10 text-center text-sm text-mute">{empty ?? t.dash.noRecords}</p>}

      <div className="flex items-center justify-between border-t border-fg/10 px-4 py-3 text-xs font-medium text-mute">
        <span>
          {tf(t.dash.records, { n: filtered.length })}
        </span>
        {pages > 1 && (
          <span className="flex items-center gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="grid h-8 w-8 place-items-center border border-fg/10 disabled:opacity-30" aria-label={t.dash.prevPage}>
              <Icon name="chevronLeft" size={14} />
            </button>
            {page + 1} / {pages}
            <button type="button" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} className="grid h-8 w-8 place-items-center border border-fg/10 disabled:opacity-30" aria-label={t.dash.nextPage}>
              <Icon name="chevronRight" size={14} />
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

export function IconButton({ icon, label, onClick, tone }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; onClick: () => void; tone?: "danger" }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={cn("grid h-8 w-8 place-items-center border border-transparent text-mute transition-colors hover:border-fg/15", tone === "danger" ? "hover:text-absent" : "hover:text-fg")}>
      <Icon name={icon} size={15} />
    </button>
  );
}

/** Status chip; pass `label` for the translated text (status stays the stable key for colour). */
export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone: Record<string, string> = {
    active: "bg-present/15 text-present",
    published: "bg-present/15 text-present",
    accepted: "bg-present/15 text-present",
    completed: "bg-present/15 text-present",
    finished: "bg-fg/10 text-fg-dim",
    invited: "bg-late/15 text-late",
    trial: "bg-late/15 text-late",
    "trial-booked": "bg-late/15 text-late",
    contacted: "bg-[#2f6fb3]/12 text-[#2f6fb3]",
    scheduled: "bg-[#2f6fb3]/12 text-[#2f6fb3]",
    upcoming: "bg-[#2f6fb3]/12 text-[#2f6fb3]",
    new: "bg-accent/15 text-accent",
    private: "bg-maroon/15 text-maroon",
    public: "bg-fg/10 text-fg-dim",
    suspended: "bg-absent/15 text-absent",
    inactive: "bg-absent/15 text-absent",
    declined: "bg-absent/15 text-absent",
    cancelled: "bg-absent/15 text-absent",
    paid: "bg-present/15 text-present",
    partial: "bg-late/15 text-late",
    unpaid: "bg-absent/15 text-absent",
  };
  return <span className={cn("inline-flex items-center px-2 py-0.5 text-xs font-medium", tone[status] ?? "bg-fg/10 text-fg-dim", "rtl:text-xs")}>{label ?? status.replace("-", " ")}</span>;
}
