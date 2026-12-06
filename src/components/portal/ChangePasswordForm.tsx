"use client";

import { useActionState } from "react";
import { changePassword, type ChangePasswordState } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useDict } from "@/i18n/client";

/** Change your own password: current + new + confirm. Shared by the portal and the dashboard. */
export function ChangePasswordForm({ phone }: { phone: string }) {
  const P = useDict().portal.password;
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changePassword, {});
  const error = state.error ? P[state.error] : undefined;
  return (
    // a successful save remounts the form so the fields clear
    <form key={state.done ? "done" : "form"} action={action} className="flex max-w-md flex-col gap-5" noValidate>
      {/* lets password managers update the saved credential for this account */}
      <input type="tel" name="username" autoComplete="username" value={phone} readOnly hidden />
      <Field id="pw-current" label={P.current} required>
        <Input id="pw-current" name="current" type="password" dir="ltr" autoComplete="current-password" required invalid={state.error === "errCurrent"} />
      </Field>
      <Field id="pw-next" label={P.next} required>
        <Input id="pw-next" name="next" type="password" dir="ltr" autoComplete="new-password" minLength={8} required invalid={!!error && state.error !== "errCurrent"} />
      </Field>
      <Field id="pw-confirm" label={P.confirm} required>
        <Input id="pw-confirm" name="confirm" type="password" dir="ltr" autoComplete="new-password" minLength={8} required invalid={state.error === "errMatch"} />
      </Field>
      {error && (
        <p role="alert" className="flex items-center gap-2 text-sm text-absent">
          <Icon name="close" size={14} /> {error}
        </p>
      )}
      {state.done && (
        <p role="status" className="flex items-center gap-2 text-sm text-present">
          <Icon name="check" size={14} /> {P.done}
        </p>
      )}
      <Button type="submit" icon="lock" disabled={pending} className="self-start">
        {pending ? P.submitting : P.submit}
      </Button>
    </form>
  );
}
