"use client";

import { useActionState } from "react";
import { setPasswordFromLink } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useDict, useLocale } from "@/i18n/client";

export function AccessForm({ token, phone }: { token: string; phone: string }) {
  const A = useDict().portal.access;
  const locale = useLocale();
  const [state, action, pending] = useActionState(setPasswordFromLink, {});
  const error = state.error ? A[state.error] : undefined;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="lang" value={locale} />
      <input type="hidden" name="token" value={token} />
      {/* Lets password managers save the new credential against the right account. */}
      <input type="tel" name="username" autoComplete="username" value={phone} readOnly hidden />
      <Field id="password" label={A.password} required>
        <Input id="password" name="password" type="password" dir="ltr" autoComplete="new-password" minLength={8} required invalid={!!error} describedBy={error ? "access-error" : undefined} />
      </Field>
      <Field id="confirm" label={A.confirm} required>
        <Input id="confirm" name="confirm" type="password" dir="ltr" autoComplete="new-password" minLength={8} required invalid={!!error} describedBy={error ? "access-error" : undefined} />
      </Field>
      {error && (
        <p id="access-error" role="alert" className="flex items-center gap-2 text-sm text-absent">
          <Icon name="close" size={14} /> {error}
        </p>
      )}
      <Button type="submit" size="lg" icon="arrow" disabled={pending} className="w-full">
        {pending ? A.submitting : A.submit}
      </Button>
    </form>
  );
}
