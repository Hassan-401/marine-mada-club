"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatPhone, intlPhone } from "@/lib/phone";
import { useOrigin } from "@/lib/useOrigin";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";

export type Credentials = { name: string; phone: string; password: string } | null;

/**
 * Shown once after the owner creates a staff account or sets a new password:
 * the sign-in number and password to send to the person (copy or WhatsApp).
 * The password only lives in this browser tab — it is never stored in plain text.
 */
export function CredentialsDialog({ creds, onClose }: { creds: Credentials; onClose: () => void }) {
  const C = useDict().admin.creds;
  const locale = useLocale();
  const loginUrl = `${useOrigin()}${locale === "en" ? "/en" : ""}/portal/login`;
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!creds) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [creds, onClose]);
  if (!creds) return null;
  const text = tf(C.message, { name: creds.name, url: loginUrl, phone: creds.phone, password: creds.password });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  const row = (label: string, value: string) => (
    <div className="flex items-center justify-between gap-3 border-b border-fg/10 py-2.5 last:border-0">
      <span className="text-sm text-mute">{label}</span>
      <span dir="ltr" className="select-all font-mono text-sm">
        {value}
      </span>
    </div>
  );
  // portal: an animated (transformed) ancestor would otherwise trap the fixed overlay
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="creds-title">
      <div className="absolute inset-0 bg-paper-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-fg/10 bg-paper-900 p-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent">
          <Icon name="lock" size={18} />
        </span>
        <h2 id="creds-title" className="mt-5 text-xl font-semibold">
          {tf(C.title, { name: creds.name })}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-dim">{C.body}</p>
        <div className="mt-4 rounded-xl border border-fg/10 bg-paper-850 px-4">
          {row(C.phone, formatPhone(creds.phone))}
          {row(C.password, creds.password)}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {C.close}
          </Button>
          <Button variant="outline" iconLeft={copied ? "check" : "link"} onClick={copy}>
            {copied ? C.copied : C.copy}
          </Button>
          <a
            href={`https://wa.me/${intlPhone(creds.phone).replace("+", "")}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-5 text-sm font-medium text-white hover:brightness-95"
          >
            <Icon name="message" size={16} /> {C.whatsapp}
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
