"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { submitLead } from "@/app/actions/public";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { useLenis } from "@/components/animations/SmoothScroll";
import { errorText, type FieldErrors } from "@/lib/validation";
import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

export const OPEN_JOIN = "mm:open-join";

/** Any "reserve your place" button: opens the quick form. */
export function JoinButton(props: Omit<React.ComponentProps<typeof Button>, "onClick" | "type">) {
  return <Button icon="arrow" {...props} type="button" onClick={() => window.dispatchEvent(new Event(OPEN_JOIN))} />;
}

const YEARS = Array.from({ length: 2021 - 2007 + 1 }, (_, i) => 2021 - i);

/**
 * The quickest way in: a floating button on every page that opens a four-field
 * form (player's name, year of birth, phone, optional note). No account — the
 * club calls back and walks the family through registration.
 */
export function QuickJoin({ floating = true }: { floating?: boolean }) {
  const t = useDict();
  const Q = t.quick;
  const lenis = useLenis();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ name: "", birthYear: "", phone: "", note: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const [shown, setShown] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);

  // the hero and the header already carry the call to action — show the floating one after them
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_JOIN, show);
    return () => window.removeEventListener(OPEN_JOIN, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    lenis?.stop();
    document.body.style.overflow = "hidden";
    setTimeout(() => dialog.current?.querySelector<HTMLElement>("input, button")?.focus(), 50);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      lenis?.start();
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open, lenis]);

  const set = (k: keyof typeof data, v: string) => {
    setData((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const err = (k: string) => errorText(t.validation, errors[k]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await submitLead(data);
      if (res.ok) setDone(true);
      else setErrors(res.errors);
    });
  };

  const close = () => {
    setOpen(false);
    if (done) {
      setDone(false);
      setData({ name: "", birthYear: "", phone: "", note: "" });
    }
  };

  return (
    <>
      {floating && (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "fixed bottom-4 end-4 z-[70] flex h-12 items-center gap-2 rounded-full bg-maroon px-5 text-sm font-semibold text-snow shadow-[0_12px_30px_-8px_rgba(107,20,36,0.7)] ring-1 ring-white/15 transition-[transform,opacity] duration-500 hover:-translate-y-0.5 sm:bottom-6 sm:end-6 sm:h-14 sm:px-6",
          (open || !shown) && "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        <Icon name="flag" size={16} />
        {Q.fab}
      </button>
      )}

      {open && (
        <div ref={dialog} className="fixed inset-0 z-[90] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="quick-title" data-lenis-prevent="">
          <div className="absolute inset-0 bg-paper-950/70 backdrop-blur-sm" onClick={close} />
          <div className="relative max-h-[92svh] w-full overflow-y-auto rounded-t-3xl bg-paper-900 p-6 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-8">
            <button type="button" onClick={close} className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full text-mute hover:bg-fg/5 hover:text-fg" aria-label={t.common.close}>
              <Icon name="close" size={18} />
            </button>
            {done ? (
              <div className="py-6 text-center" role="status">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-present/15 text-present">
                  <Icon name="check" size={28} strokeWidth={2.4} />
                </span>
                <h2 className="mt-5 font-display text-2xl">{Q.doneTitle}</h2>
                <p className="mt-2 text-fg-dim">{Q.doneText}</p>
                <Button className="mt-6" variant="outline" onClick={close} icon={null}>
                  {t.common.close}
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <p className="eyebrow !text-accent">{Q.eyebrow}</p>
                <h2 id="quick-title" className="mt-2 font-display text-2xl leading-tight">
                  {Q.title}
                </h2>
                <p className="mt-2 text-sm text-fg-dim">{Q.lead}</p>
                <div className="mt-6 grid gap-4">
                  <Field id="q-name" label={Q.name} required error={err("name")}>
                    <Input id="q-name" autoComplete="name" value={data.name} onChange={(e) => set("name", e.target.value)} invalid={!!err("name")} />
                  </Field>
                  <div className="grid gap-4">
                    <Field id="q-year" label={Q.birthYear}>
                      <Select id="q-year" value={data.birthYear} onChange={(e) => set("birthYear", e.target.value)}>
                        <option value="">{Q.select}</option>
                        {YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field id="q-phone" label={Q.phone} hint={Q.phoneHint} required error={err("phone")}>
                      <Input id="q-phone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="01x xxxx xxxx" value={data.phone} onChange={(e) => set("phone", e.target.value)} invalid={!!err("phone")} />
                    </Field>
                  </div>
                  <Field id="q-note" label={Q.note}>
                    <Textarea id="q-note" className="min-h-20" value={data.note} onChange={(e) => set("note", e.target.value)} maxLength={500} />
                  </Field>
                </div>
                {errors.form && <p className="mt-3 text-sm text-absent">{err("form")}</p>}
                <Button type="submit" className="mt-6 w-full" disabled={pending} icon="arrow">
                  {pending ? t.common.sending : Q.submit}
                </Button>
                <p className="mt-3 text-center text-xs text-mute">{Q.privacy}</p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
