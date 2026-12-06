"use client";

import { useState, useTransition } from "react";
import { contactSchema, flatten, errorText, type FieldErrors } from "@/lib/validation";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";
import { submitContact } from "@/app/actions/public";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function ContactForm() {
  const t = useDict();
  const c = t.contactForm;
  const [data, setData] = useState({ name: "", email: "", phone: "", topic: "General", message: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [ref, setRef] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof data, v: string) => {
    setData((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = contactSchema.safeParse(data);
    if (!r.success) return setErrors(flatten(r.error));
    start(async () => {
      const res = await submitContact(data);
      if (res.ok) setRef(res.reference);
      else setErrors(res.errors);
    });
  };

  if (ref)
    return (
      <div role="status" className="border border-fg/10 bg-paper-900 p-8">
        <Icon name="check" size={28} className="text-accent" />
        <p className="mt-6 font-display text-big">{c.sent}</p>
        <p className="mt-3 text-fg-dim">{tf(c.sentText, { ref })}</p>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 sm:grid-cols-2">
      <Field id="c-name" label={c.name} required error={errorText(t.validation, errors.name)}>
        <Input id="c-name" autoComplete="name" value={data.name} onChange={(e) => set("name", e.target.value)} invalid={!!errors.name} describedBy={errors.name ? "c-name-error" : undefined} />
      </Field>
      <Field id="c-email" label={c.email} required error={errorText(t.validation, errors.email)}>
        <Input id="c-email" type="email" autoComplete="email" value={data.email} onChange={(e) => set("email", e.target.value)} invalid={!!errors.email} describedBy={errors.email ? "c-email-error" : undefined} />
      </Field>
      <Field id="c-phone" label={c.phone} error={errorText(t.validation, errors.phone)}>
        <Input id="c-phone" type="tel" autoComplete="tel" value={data.phone} onChange={(e) => set("phone", e.target.value)} invalid={!!errors.phone} />
      </Field>
      <Field id="c-topic" label={c.topic}>
        <Select id="c-topic" value={data.topic} onChange={(e) => set("topic", e.target.value)}>
          {(["General", "Registration", "Trials", "Partnerships", "Media"] as const).map((k) => (
            <option key={k} value={k}>
              {c.topics[k]}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="c-message" label={c.message} required error={errorText(t.validation, errors.message)} className="sm:col-span-2">
        <Textarea id="c-message" rows={6} value={data.message} onChange={(e) => set("message", e.target.value)} invalid={!!errors.message} describedBy={errors.message ? "c-message-error" : undefined} />
      </Field>
      <div className="sm:col-span-2">
        {errors.form && (
          <p role="alert" className="mb-4 text-sm text-absent">
            {errorText(t.validation, errors.form)}
          </p>
        )}
        <Button type="submit" icon="arrow" disabled={pending}>
          {pending ? t.common.sending : c.send}
        </Button>
      </div>
    </form>
  );
}
