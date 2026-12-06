import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Accessible form primitives — labels, hints and errors wired via aria-*. */

export function Field({ id, label, hint, error, required, children, className }: { id: string; label: string; hint?: string; error?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-medium text-fg-dim">
        {label}
        {required && <span className="ms-1 text-accent" aria-hidden>*</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-mute">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-absent">
          {error}
        </p>
      )}
    </div>
  );
}

const control =
  "w-full rounded-xl border border-fg/15 bg-paper-850 px-4 text-base text-fg placeholder:text-faint transition-colors focus:border-accent focus:outline-none focus-visible:outline-none aria-[invalid=true]:border-absent disabled:opacity-50";

export function Input({ className, invalid, describedBy, ...rest }: ComponentPropsWithoutRef<"input"> & { invalid?: boolean; describedBy?: string }) {
  return <input className={cn(control, "h-11", className)} aria-invalid={invalid || undefined} aria-describedby={describedBy} {...rest} />;
}

export function Textarea({ className, invalid, describedBy, ...rest }: ComponentPropsWithoutRef<"textarea"> & { invalid?: boolean; describedBy?: string }) {
  return <textarea className={cn(control, "min-h-32 py-3", className)} aria-invalid={invalid || undefined} aria-describedby={describedBy} {...rest} />;
}

export function Select({ className, invalid, describedBy, children, ...rest }: ComponentPropsWithoutRef<"select"> & { invalid?: boolean; describedBy?: string }) {
  return (
    <div className="relative">
      <select className={cn(control, "h-11 appearance-none pe-10", className)} aria-invalid={invalid || undefined} aria-describedby={describedBy} {...rest}>
        {children}
      </select>
      <svg className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}

/** Large selectable card (radio) — used for program / slot selection. */
export function ChoiceCard({ name, value, checked, onChange, title, meta, children, accent }: { name: string; value: string; checked: boolean; onChange: (v: string) => void; title: string; meta?: string; children?: ReactNode; accent?: string }) {
  return (
    <label className={cn("group relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors", checked ? "border-accent bg-accent/[0.06]" : "border-fg/15 hover:border-fg/35")}>
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="sr-only" />
      <span className="flex items-start justify-between gap-3">
        <span>
          {meta && (
            <span className="block text-xs font-medium" style={{ color: accent }}>
              {meta}
            </span>
          )}
          <span className="mt-1 block font-display text-lg">{title}</span>
        </span>
        <span className={cn("mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border", checked ? "border-accent" : "border-fg/30")}>
          <span className={cn("h-2.5 w-2.5 rounded-full bg-accent transition-transform", checked ? "scale-100" : "scale-0")} />
        </span>
      </span>
      {children}
    </label>
  );
}

export function Checkbox({ id, checked, onChange, children, invalid }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: ReactNode; invalid?: boolean }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-fg-dim">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" aria-invalid={invalid || undefined} />
      <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent-bright", checked ? "border-accent bg-accent text-paper-950" : invalid ? "border-absent" : "border-fg/30")}>
        {checked && (
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7" />
          </svg>
        )}
      </span>
      <span>{children}</span>
    </label>
  );
}
