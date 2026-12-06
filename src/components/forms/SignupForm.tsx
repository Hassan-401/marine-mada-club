"use client";

import { useState, useTransition } from "react";
import Link from "@/i18n/Link";
import { createPlayerAccount } from "@/app/actions/public";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { JoinButton } from "@/components/forms/QuickJoin";
import { errorText, signupSchema, flatten, type FieldErrors } from "@/lib/validation";
import { useDict } from "@/i18n/client";

const EMPTY = { firstName: "", lastName: "", dob: "", position: "", medical: "", guardianPhone: "", playerPhone: "", password: "", confirm: "" };
const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"] as const;

/**
 * Player account: only the fields the club needs. The server checks that the
 * club approved a booking made with the same phone number before creating it.
 */
export function SignupForm() {
  const t = useDict();
  const S = t.signup;
  const [data, setData] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, start] = useTransition();
  const set = (k: keyof typeof EMPTY, v: string) => {
    setData((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const err = (k: string) => errorText(t.validation, errors[k]);
  const input = (k: keyof typeof EMPTY) => ({ id: `s-${k}`, value: data[k], invalid: !!err(k), onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value) });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = signupSchema.safeParse(data);
    if (!check.success) return setErrors(flatten(check.error));
    start(async () => {
      // success redirects to the player portal
      const res = await createPlayerAccount(data);
      if (res && !res.ok) setErrors(res.errors);
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="s-firstName" label={S.firstName} required error={err("firstName")}>
          <Input {...input("firstName")} autoComplete="given-name" maxLength={40} />
        </Field>
        <Field id="s-lastName" label={S.lastName} required error={err("lastName")}>
          <Input {...input("lastName")} autoComplete="family-name" maxLength={40} />
        </Field>
        <Field id="s-dob" label={S.dob} required error={err("dob")}>
          <Input {...input("dob")} type="date" dir="ltr" min="2005-01-01" max="2022-12-31" />
        </Field>
        <Field id="s-position" label={S.position} required error={err("position")}>
          <Select id="s-position" value={data.position} invalid={!!err("position")} onChange={(e) => set("position", e.target.value)}>
            <option value="">{S.select}</option>
            {POSITIONS.map((p) => (
              <option key={p} value={p}>
                {t.enums.position[p]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="s-medical" label={S.medical} hint={S.medicalHint} error={err("medical")}>
        <Textarea id="s-medical" className="min-h-20" value={data.medical} onChange={(e) => set("medical", e.target.value)} maxLength={500} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="s-playerPhone" label={S.playerPhone} hint={S.playerPhoneHint} required error={err("playerPhone")}>
          <Input {...input("playerPhone")} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="01x xxxx xxxx" />
        </Field>
        <Field id="s-guardianPhone" label={S.guardianPhone} required error={err("guardianPhone")}>
          <Input {...input("guardianPhone")} type="tel" inputMode="tel" dir="ltr" placeholder="01x xxxx xxxx" />
        </Field>
        <Field id="s-password" label={S.password} required error={err("password")}>
          <Input {...input("password")} type="password" dir="ltr" autoComplete="new-password" />
        </Field>
        <Field id="s-confirm" label={S.confirm} required error={err("confirm")}>
          <Input {...input("confirm")} type="password" dir="ltr" autoComplete="new-password" />
        </Field>
      </div>
      {errors.form && (
        <p role="alert" className="flex items-center gap-2 text-sm text-absent">
          <Icon name="close" size={14} /> {err("form")}
        </p>
      )}
      <Button type="submit" size="lg" icon="arrow" disabled={pending} className="w-full">
        {pending ? S.submitting : S.submit}
      </Button>
      <div className="flex flex-col items-center gap-2 border-t border-fg/10 pt-5 text-center text-sm text-fg-dim">
        <p>
          {S.haveAccount}{" "}
          <Link href="/portal/login" className="font-medium text-accent underline-offset-4 hover:underline">
            {S.signIn}
          </Link>
        </p>
        <p className="flex flex-wrap items-center justify-center gap-2">
          {S.notBooked}
          <JoinButton variant="ghost" size="sm" icon={null} className="!px-1 !text-accent underline-offset-4 hover:underline">
            {S.reserve}
          </JoinButton>
        </p>
      </div>
    </form>
  );
}
