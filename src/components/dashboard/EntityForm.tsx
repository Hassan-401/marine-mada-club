"use client";

import { useState, type KeyboardEvent } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";
import { useErr } from "./useErr";

export type FieldDef =
  | { name: string; label: string; type: "text" | "email" | "tel" | "date" | "number" | "datetime-local" | "time" | "password"; required?: boolean; span?: 2; hint?: string; min?: number; max?: number; placeholder?: string }
  | { name: string; label: string; type: "textarea"; required?: boolean; span?: 2; hint?: string }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; required?: boolean; span?: 2; hint?: string }
  | { name: string; label: string; type: "multiselect"; options: { value: string; label: string }[]; required?: boolean; span?: 2; hint?: string }
  | { name: string; label: string; type: "tags"; required?: boolean; span?: 2; hint?: string; placeholder?: string };

export type FormValues = Record<string, string | string[]>;

/** Config-driven form used by every admin create/edit drawer. */
export function EntityForm({ id, fields, values, onChange, errors }: { id: string; fields: FieldDef[]; values: FormValues; onChange: (v: FormValues) => void; errors: Record<string, string> }) {
  const t = useDict();
  const errText = useErr();
  const set = (k: string, v: string | string[]) => onChange({ ...values, [k]: v });
  return (
    <form id={id} className="grid gap-5 sm:grid-cols-2" noValidate onSubmit={(e) => e.preventDefault()}>
      {fields.map((f) => {
        const fid = `${id}-${f.name}`;
        const err = errText(errors[f.name]);
        const common = { id: fid, invalid: !!err, describedBy: err ? `${fid}-error` : undefined };
        return (
          <Field key={f.name} id={fid} label={f.label} required={f.required} error={err} hint={f.hint} className={cn(f.span === 2 && "sm:col-span-2")}>
            {f.type === "textarea" ? (
              <Textarea {...common} value={(values[f.name] as string) ?? ""} onChange={(e) => set(f.name, e.target.value)} />
            ) : f.type === "select" ? (
              <Select {...common} value={(values[f.name] as string) ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                <option value="">{t.dash.select}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            ) : f.type === "multiselect" ? (
              <MultiSelect id={fid} options={f.options} value={(values[f.name] as string[]) ?? []} onChange={(v) => set(f.name, v)} />
            ) : f.type === "tags" ? (
              <TagInput id={fid} value={(values[f.name] as string[]) ?? []} onChange={(v) => set(f.name, v)} placeholder={f.placeholder} />
            ) : (
              <Input {...common} type={f.type} autoComplete={f.type === "password" ? "new-password" : undefined} dir={f.type === "password" ? "ltr" : undefined} min={"min" in f ? f.min : undefined} max={"max" in f ? f.max : undefined} placeholder={"placeholder" in f ? f.placeholder : undefined} value={(values[f.name] as string) ?? ""} onChange={(e) => set(f.name, e.target.value)} />
            )}
          </Field>
        );
      })}
    </form>
  );
}

function MultiSelect({ id, options, value, onChange }: { id: string; options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const t = useDict();
  const [q, setQ] = useState("");
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="border border-fg/15 bg-paper-900">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 border-b border-fg/10 p-2">
          {value.map((v) => (
            <li key={v} className="flex items-center gap-1 bg-accent/15 px-2 py-1 text-xs text-accent">
              {options.find((o) => o.value === v)?.label}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={t.dash.remove}>
                <Icon name="close" size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {options.length > 6 && <input id={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.dash.filter} className="w-full border-b border-fg/10 bg-transparent px-3 py-2 text-sm focus:outline-none" />}
      <ul className="max-h-44 overflow-y-auto p-1" role="listbox" aria-multiselectable="true" aria-labelledby={id}>
        {shown.map((o) => {
          const on = value.includes(o.value);
          return (
            <li key={o.value}>
              <button type="button" role="option" aria-selected={on} onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])} className="flex w-full items-center gap-2 px-2 py-1.5 text-start text-sm hover:bg-fg/5">
                <span className={cn("grid h-4 w-4 place-items-center border", on ? "border-accent bg-accent text-paper-950" : "border-fg/30")}>{on && <Icon name="check" size={10} strokeWidth={3} />}</span>
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TagInput({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const tt = useDict();
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setDraft("");
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add();
    }
    if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 border border-fg/15 bg-paper-900 p-2 focus-within:border-accent">
      {value.map((t) => (
        <span key={t} className="flex items-center gap-1 bg-fg/[0.08] px-2 py-1 text-xs">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={tf(tt.dash.removeItem, { name: t })}>
            <Icon name="close" size={11} />
          </button>
        </span>
      ))}
      <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={key} onBlur={add} placeholder={placeholder ?? tt.dash.typeEnter} className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm focus:outline-none" />
    </div>
  );
}
