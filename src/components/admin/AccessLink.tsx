"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { issueAccessLink } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { useErr } from "@/components/dashboard/useErr";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";

export type AccessLinkState = { name: string; url: string } | null;

/**
 * Shows a one-time sign-in link for a player or coach. The academy sends it
 * by WhatsApp / SMS / email — the person then chooses their own password.
 */
export function AccessLinkDialog({ link, onClose }: { link: AccessLinkState; onClose: () => void }) {
  const A = useDict().admin.access;
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!link) return;
    input.current?.select();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [link, onClose]);
  if (!link) return null;
  const copied = copiedUrl === link.url;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
    } catch {
      input.current?.select();
      document.execCommand("copy");
    }
    setCopiedUrl(link.url);
  };
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="access-title">
      <div className="absolute inset-0 bg-paper-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-fg/10 bg-paper-900 p-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent">
          <Icon name="lock" size={18} />
        </span>
        <h2 id="access-title" className="mt-5 text-xl font-semibold">
          {tf(A.title, { name: link.name })}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-dim">{tf(A.body, { name: link.name })}</p>
        <input
          ref={input}
          readOnly
          value={link.url}
          dir="ltr"
          className="mt-5 h-11 w-full rounded-xl border border-fg/15 bg-paper-850 px-3 font-mono text-xs"
          onFocus={(e) => e.target.select()}
          aria-label={A.action}
        />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {A.close}
          </Button>
          <Button iconLeft={copied ? "check" : "link"} onClick={copy}>
            {copied ? A.copied : A.copy}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Row action: issue a fresh link (revokes older unused ones). */
export function AccessLinkButton({ entity, id, name, onLink }: { entity: "player" | "coach"; id: string; name: string; onLink: (l: AccessLinkState) => void }) {
  const A = useDict().admin.access;
  const toast = useToast();
  const errText = useErr();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={(e) => {
        e.stopPropagation();
        start(async () => {
          const res = await issueAccessLink(entity, id);
          if (!res.ok || !res.inviteUrl) return toast({ tone: "error", title: errText(res.ok ? "couldNotSave" : res.error) ?? A.action });
          onLink({ name, url: res.inviteUrl });
        });
      }}
      className="grid h-8 w-8 place-items-center text-mute hover:text-fg disabled:opacity-40"
      aria-label={`${A.action} — ${name}`}
      title={A.action}
    >
      <Icon name="link" size={15} />
    </button>
  );
}
