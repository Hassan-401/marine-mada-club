"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteDepartment, saveDepartment } from "@/app/actions/club";
import { Card } from "@/components/dashboard/ui";
import { useToast } from "@/components/dashboard/Toast";
import { useErr } from "@/components/dashboard/useErr";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";

type Dept = { id: string; name: string; sortOrder: number; count: number };

/** Departments of the members page: name + order, add / rename / delete. */
export function DepartmentsBoard({ rows }: { rows: Dept[] }) {
  const t = useDict();
  const D = t.admin.departments;
  const toast = useToast();
  const errText = useErr();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState<{ id?: string; name: string; sortOrder: string } | null>(null);

  const save = () =>
    edit &&
    start(async () => {
      const res = await saveDepartment({ name: edit.name, sortOrder: edit.sortOrder || 0 }, edit.id);
      if (!res.ok) return toast({ tone: "error", title: res.errors?.name ? D.nameRequired : (errText(res.error) ?? t.dash.errors.couldNotSave) });
      setEdit(null);
      toast({ tone: "success", title: D.saved });
      router.refresh();
    });

  const remove = (d: Dept) =>
    confirm(tf(D.confirmDelete, { name: d.name })) &&
    start(async () => {
      const res = await deleteDepartment(d.id);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.couldNotDelete });
      router.refresh();
    });

  const form = (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Input aria-label={D.name} placeholder={D.name} value={edit?.name ?? ""} onChange={(e) => setEdit((x) => x && { ...x, name: e.target.value })} className="min-w-40 flex-1" autoFocus />
      <Input aria-label={D.order} title={D.order} type="number" min={0} max={999} value={edit?.sortOrder ?? ""} onChange={(e) => setEdit((x) => x && { ...x, sortOrder: e.target.value })} className="w-20" dir="ltr" />
      <Button type="submit" size="sm" icon="check" disabled={pending}>
        {t.dash.save}
      </Button>
      <Button type="button" size="sm" variant="ghost" icon={null} onClick={() => setEdit(null)}>
        {t.dash.cancel}
      </Button>
    </form>
  );

  return (
    <Card title={D.title} icon="list" className="mb-6" action={!edit && <Button size="sm" iconLeft="plus" icon={null} onClick={() => setEdit({ name: "", sortOrder: String((rows.at(-1)?.sortOrder ?? 0) + 1) })}>{D.add}</Button>}>
      <p className="mb-4 text-sm text-fg-dim">{D.desc}</p>
      {edit && !edit.id && <div className="mb-4">{form}</div>}
      <ul className="flex flex-col divide-y divide-fg/10 border-y border-fg/10">
        {rows.map((d) => (
          <li key={d.id} className="py-2.5">
            {edit?.id === d.id ? (
              form
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-fg/[0.06] font-mono text-xs">{d.sortOrder}</span>
                  <span className="truncate font-medium">{d.name}</span>
                  <span className="shrink-0 text-xs text-mute">{tf(D.count, { n: d.count })}</span>
                </span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => setEdit({ id: d.id, name: d.name, sortOrder: String(d.sortOrder) })} className="grid h-8 w-8 place-items-center text-mute hover:text-fg" aria-label={tf(D.editOne, { name: d.name })}>
                    <Icon name="edit" size={14} />
                  </button>
                  <button type="button" disabled={pending} onClick={() => remove(d)} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={tf(D.deleteOne, { name: d.name })}>
                    <Icon name="trash" size={14} />
                  </button>
                </span>
              </div>
            )}
          </li>
        ))}
        {rows.length === 0 && <li className="py-3 text-sm text-mute">{D.empty}</li>}
      </ul>
    </Card>
  );
}
