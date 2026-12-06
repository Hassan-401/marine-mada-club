"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCategories } from "@/app/actions/club";
import { Card } from "@/components/dashboard/ui";
import { useToast } from "@/components/dashboard/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { useDict } from "@/i18n/client";

/** Owner → Site settings: the category name of each birth-year group (shown on the home page). */
export function CategoriesForm({ rows }: { rows: { id: string; name: string; category: string }[] }) {
  const t = useDict();
  const C = t.admin.categories;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [values, setValues] = useState(() => Object.fromEntries(rows.map((r) => [r.id, r.category])));
  return (
    <Card title={C.title} icon="grid" className="mt-6">
      <p className="mb-4 text-sm text-fg-dim">{C.desc}</p>
      <form
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await saveCategories(values);
            toast(res.ok ? { tone: "success", title: C.saved } : { tone: "error", title: t.dash.errors.couldNotSave });
            if (res.ok) router.refresh();
          });
        }}
      >
        {rows.map((r) => (
          <Field key={r.id} id={`cat-${r.id}`} label={r.name}>
            <Input id={`cat-${r.id}`} value={values[r.id] ?? ""} maxLength={40} onChange={(e) => setValues((v) => ({ ...v, [r.id]: e.target.value }))} />
          </Field>
        ))}
        <Button type="submit" size="sm" icon="check" disabled={pending} className="sm:col-span-2 sm:justify-self-start lg:col-span-5">
          {pending ? t.dash.saving : t.dash.save}
        </Button>
      </form>
    </Card>
  );
}
