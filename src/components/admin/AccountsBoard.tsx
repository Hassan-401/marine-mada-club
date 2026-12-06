"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addOfficeAccount, removeOfficeAccount, setOfficePassword } from "@/app/actions/accounts";
import { CredentialsDialog, type Credentials } from "@/components/admin/Credentials";
import { AvatarButton } from "@/components/portal/AvatarEditor";
import { Card } from "@/components/dashboard/ui";
import { StatusPill } from "@/components/dashboard/DataTable";
import { useToast } from "@/components/dashboard/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { useDict } from "@/i18n/client";

type Level = "office" | "media";
type Row = { id: string; name: string; phone: string; avatar?: string; status: string; level: Level };

/** Owner → Accounts & access: office and media staff, created with a password the owner sets. */
export function AccountsBoard({ rows }: { rows: Row[] }) {
  const t = useDict();
  const A = t.admin.accounts;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState<{ name: string; phone: string; password: string; level: Level }>({ name: "", phone: "", password: "", level: "office" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [creds, setCreds] = useState<Credentials>(null);
  const [resetting, setResetting] = useState<{ id: string; password: string } | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string; errors?: Record<string, string> }>, success?: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) {
        if (res.errors) return setErrors(res.errors);
        return toast({ tone: "error", title: t.dash.errors.couldNotUpdate });
      }
      if (success) toast({ tone: "success", title: success });
      router.refresh();
    });
  const err = (k: string) => (errors[k] ? (t.dash.errors as Record<string, string>)[errors[k]] ?? t.dash.errors.invalid : undefined);

  return (
    <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr] xl:items-start">
      <Card title={A.officeTitle} icon="users">
        <p className="mb-4 text-sm text-fg-dim">{A.officeDesc}</p>
        {rows.length === 0 ? (
          <p className="text-sm text-mute">{A.officeEmpty}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-fg/10 border-y border-fg/10">
            {rows.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <AvatarButton userId={r.id} name={r.name} avatar={r.avatar} className="h-10 w-10 border border-fg/15" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{r.name}</span>
                    <span className="block text-xs text-mute">
                      {A.levels[r.level]} · <span dir="ltr">{formatPhone(r.phone)}</span>
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusPill status={r.status === "active" ? "active" : "inactive"} label={r.status === "active" ? A.statusActive : A.statusNoPassword} />
                    <button type="button" disabled={pending} onClick={() => setResetting(resetting?.id === r.id ? null : { id: r.id, password: "" })} className="grid h-8 w-8 place-items-center text-mute hover:text-fg" aria-label={A.setPassword} title={A.setPassword}>
                      <Icon name="lock" size={14} />
                    </button>
                    <button type="button" disabled={pending} onClick={() => confirm(A.confirmRemove) && run(() => removeOfficeAccount(r.id))} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={A.remove} title={A.remove}>
                      <Icon name="trash" size={14} />
                    </button>
                  </span>
                </div>
                {resetting?.id === r.id && (
                  <form
                    className="mt-3 flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setErrors({});
                      const pw = resetting.password;
                      run(async () => {
                        const res = await setOfficePassword(r.id, pw);
                        if (res.ok) {
                          setResetting(null);
                          setCreds({ name: r.name, phone: r.phone, password: pw });
                        }
                        return res;
                      }, A.passwordSaved);
                    }}
                  >
                    <Field id={`reset-${r.id}`} label={A.newPassword} error={err("password")} className="min-w-48 flex-1">
                      <Input id={`reset-${r.id}`} type="password" autoComplete="new-password" dir="ltr" value={resetting.password} onChange={(e) => setResetting({ id: r.id, password: e.target.value })} invalid={!!errors.password} />
                    </Field>
                    <Button type="submit" size="sm" disabled={pending} icon="check">
                      {A.savePassword}
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-mute">{A.coachHint}</p>
      </Card>

      <Card title={A.add} icon="plus">
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setErrors({});
            const sent = form;
            run(async () => {
              const res = await addOfficeAccount(sent);
              if (res.ok) {
                setForm({ name: "", phone: "", password: "", level: "office" });
                setCreds({ name: sent.name.trim(), phone: normalizePhone(sent.phone) ?? sent.phone, password: sent.password });
              }
              return res;
            }, A.added);
          }}
        >
          <Field id="office-name" label={A.name} error={err("name")}>
            <Input id="office-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} invalid={!!errors.name} />
          </Field>
          <Field id="office-phone" label={A.phone} error={err("phone")}>
            <Input id="office-phone" type="tel" inputMode="tel" dir="ltr" placeholder="01x xxxx xxxx" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} invalid={!!errors.phone} />
          </Field>
          <Field id="office-level" label={A.level} hint={A.levelHints[form.level]}>
            <Select id="office-level" value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value as Level }))}>
              <option value="office">{A.levels.office}</option>
              <option value="media">{A.levels.media}</option>
            </Select>
          </Field>
          <Field id="office-password" label={A.password} error={err("password")} hint={A.passwordHint}>
            <Input id="office-password" type="password" autoComplete="new-password" dir="ltr" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} invalid={!!errors.password} />
          </Field>
          <Button type="submit" disabled={pending} icon="plus" className="sm:col-span-2 sm:justify-self-start">
            {A.save}
          </Button>
        </form>
      </Card>
      <CredentialsDialog creds={creds} onClose={() => setCreds(null)} />
    </div>
  );
}
