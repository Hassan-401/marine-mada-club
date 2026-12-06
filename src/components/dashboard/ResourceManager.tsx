"use client";

import { useCallback, useState, useTransition, type ReactNode } from "react";
import { useLocaleRouter, useDict } from "@/i18n/client";
import { tf } from "@/i18n/config";
import { useErr } from "./useErr";
import { DataTable, IconButton, type Column, type Filter } from "./DataTable";
import { Drawer, ConfirmDialog } from "./Drawer";
import { EntityForm, type FieldDef, type FormValues } from "./EntityForm";
import { useToast } from "./Toast";
import { Button } from "@/components/ui/Button";
import { saveRecord, deleteRecord, type Entity } from "@/app/actions/admin";

/**
 * Generic CRUD screen: searchable table + create/edit drawer + delete confirm.
 * Writes go through server actions (role + validation on the server); the list
 * updates optimistically in local state.
 */
export function ResourceManager<T extends { id: string }>({
  entity,
  noun,
  initial,
  columns,
  fields,
  toForm,
  fromForm,
  search,
  filters,
  canWrite = true,
  canDelete = true,
  rowHref,
  extraActions,
  onSaved,
  headerActions,
}: {
  entity: Entity;
  noun: string;
  initial: T[];
  columns: Column<T>[];
  fields: FieldDef[];
  toForm: (row?: T) => FormValues;
  fromForm: (v: FormValues, id: string, prev?: T) => T;
  search?: (row: T) => string;
  filters?: Filter<T>[];
  canWrite?: boolean;
  canDelete?: boolean;
  rowHref?: (row: T) => string;
  extraActions?: (row: T) => ReactNode;
  /** Called after a successful save (e.g. to show a new account's access link). */
  onSaved?: (row: T, result: { id: string; inviteUrl?: string }, isNew: boolean, values: FormValues) => void;
  headerActions?: ReactNode;
}) {
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState<T | null | "new">(null);
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<T | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useLocaleRouter();
  const t = useDict();
  const errText = useErr();

  const open = (row?: T) => {
    setEditing(row ?? "new");
    setValues(toForm(row));
    setErrors({});
  };
  const close = useCallback(() => setEditing(null), []);

  const save = () =>
    start(async () => {
      const prev = editing === "new" ? undefined : editing ?? undefined;
      const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v]));
      const res = await saveRecord(entity, payload, prev?.id);
      if (!res.ok) {
        if (res.errors) setErrors(res.errors);
        toast({ tone: "error", title: errText(res.error, res.count) ?? t.dash.fixFields });
        return;
      }
      const row = fromForm(values, res.id, prev);
      setRows((r) => (prev ? r.map((x) => (x.id === prev.id ? row : x)) : [row, ...r]));
      toast({ tone: "success", title: tf(prev ? t.dash.updated : t.dash.created, { noun }) });
      setEditing(null);
      onSaved?.(row, res, !prev, values);
    });

  const remove = (row: T) =>
    start(async () => {
      const res = await deleteRecord(entity, row.id);
      setConfirm(null);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.couldNotDelete });
      setRows((r) => r.filter((x) => x.id !== row.id));
      toast({ tone: "success", title: tf(t.dash.deleted, { noun }) });
    });

  return (
    <>
      {(canWrite || headerActions) && (
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          {headerActions}
          {canWrite && (
            <Button iconLeft="plus" onClick={() => open()}>
              {tf(t.dash.add, { noun })}
            </Button>
          )}
        </div>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        search={search}
        filters={filters}
        onRowClick={rowHref ? (r) => router.push(rowHref(r)) : canWrite ? (r) => open(r) : undefined}
        actions={
          canWrite || canDelete || extraActions
            ? (r) => (
                <>
                  {extraActions?.(r)}
                  {canWrite && <IconButton icon="edit" label={tf(t.dash.edit, { noun })} onClick={() => open(r)} />}
                  {canDelete && <IconButton icon="trash" label={tf(t.dash.deleteTitle, { noun }).replace("?", "").replace("؟", "")} tone="danger" onClick={() => setConfirm(r)} />}
                </>
              )
            : undefined
        }
      />
      <Drawer
        open={editing !== null}
        onClose={close}
        title={tf(editing === "new" ? t.dash.add : t.dash.edit, { noun })}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {t.dash.cancel}
            </Button>
            <Button onClick={save} disabled={pending} icon="check">
              {pending ? t.dash.saving : t.dash.save}
            </Button>
          </>
        }
      >
        <EntityForm id={`${entity}-form`} fields={fields} values={values} onChange={setValues} errors={errors} />
      </Drawer>
      <ConfirmDialog open={!!confirm} title={tf(t.dash.deleteTitle, { noun })} body={t.dash.deleteBody} onCancel={() => setConfirm(null)} onConfirm={() => confirm && remove(confirm)} />
    </>
  );
}
