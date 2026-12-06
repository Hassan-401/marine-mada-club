"use client";

import { useActionState } from "react";
import Link from "@/i18n/Link";
import { login, loginAs } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useDict, useLocale } from "@/i18n/client";
import type { Role } from "@/types/domain";

export function LoginForm({ next, demo }: { next?: string; demo: boolean }) {
  const t = useDict();
  const L = t.portal.login;
  const locale = useLocale();
  const [state, action, pending] = useActionState(login, {});
  const error = state.error ? L[state.error] : undefined;
  return (
    <div className="flex flex-col gap-10">
      <form action={action} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="lang" value={locale} />
        {next && <input type="hidden" name="next" value={next} />}
        <Field id="phone" label={L.phone} required>
          <Input id="phone" name="phone" type="tel" inputMode="tel" dir="ltr" autoComplete="username" placeholder="01x xxxx xxxx" defaultValue={state.phone} key={state.phone} required invalid={!!error} describedBy={error ? "login-error" : undefined} />
        </Field>
        <Field id="password" label={L.password} required>
          <Input id="password" name="password" type="password" dir="ltr" autoComplete="current-password" required invalid={!!error} describedBy={error ? "login-error" : undefined} />
        </Field>
        {error && (
          <p id="login-error" role="alert" className="flex items-center gap-2 text-sm text-absent">
            <Icon name="close" size={14} /> {error}
          </p>
        )}
        <Button type="submit" size="lg" icon="arrow" disabled={pending} className="w-full">
          {pending ? L.submitting : L.submit}
        </Button>
        <p className="text-center text-xs text-mute">{L.forgot}</p>
        <p className="border-t border-fg/10 pt-5 text-center text-sm text-fg-dim">
          {L.noAccount}{" "}
          <Link href="/signup" className="font-medium text-accent underline-offset-4 hover:underline">
            {L.signUp}
          </Link>
        </p>
      </form>

      {demo && (
        <div>
          <div className="mb-4 flex items-center gap-4">
            <span className="h-px flex-1 bg-fg/10" />
            <span className="eyebrow">{L.demo}</span>
            <span className="h-px flex-1 bg-fg/10" />
          </div>
          <ul className="grid gap-2">
            {L.demos.map((d) => (
              <li key={d.role}>
                <form action={loginAs.bind(null, d.role as Role, locale)}>
                  <button
                    type="submit"
                    className="group flex w-full items-center justify-between gap-4 border border-fg/10 bg-paper-850 px-4 py-3.5 text-start transition-colors hover:border-accent/60"
                  >
                    <span>
                      <span className="text-xs font-medium text-accent">{d.title}</span>
                      <span className="block text-sm">{d.who}</span>
                      <span className="block text-xs text-mute">{d.hint}</span>
                    </span>
                    <Icon name="arrow" size={16} className="shrink-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
