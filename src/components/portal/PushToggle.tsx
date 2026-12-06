"use client";

import { useEffect, useState } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/app/actions/push";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { useDict, useLocale } from "@/i18n/client";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const toKey = (b64: string) => {
  const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

/**
 * Turn training reminders on for this device (Web Push). Phones get the
 * reminder 5 hours before each session; on iPhone the portal must first be
 * added to the home screen (Apple's rule for web notifications).
 */
export function PushToggle({ vapidKey, className }: { vapidKey: string | null; className?: string }) {
  const t = useDict();
  const P = t.portal.push;
  const locale = useLocale();
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!supported || !vapidKey) return alive && setState(ios && !standalone ? "ios-install" : "unsupported");
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        if (sub) await savePushSubscription(sub.toJSON(), locale); // keeps the account/language link fresh
        if (alive) setState(sub ? "on" : Notification.permission === "denied" ? "denied" : "off");
      } catch {
        if (alive) setState("unsupported");
      }
    })();
    return () => {
      alive = false;
    };
  }, [vapidKey, locale]);

  const enable = async () => {
    setBusy(true);
    setNote(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(vapidKey!) }));
      const res = await savePushSubscription(sub.toJSON(), locale);
      setState(res.ok ? "on" : "off");
      if (!res.ok) setNote(P.failed);
    } catch {
      setNote(P.failed);
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    const res = await sendTestPush();
    setNote(res.ok ? P.testSent : P.testFailed);
    setBusy(false);
  };

  if (state === "loading") return null;
  const on = state === "on";
  return (
    <div data-dash className={cn("flex flex-col gap-4 border p-5 sm:flex-row sm:items-center", on ? "border-present/30 bg-present/[0.05]" : "border-accent/30 bg-accent/[0.05]", className)}>
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", on ? "bg-present/15 text-present" : "bg-accent/15 text-accent")}>
        <Icon name="bell" size={20} />
      </span>
      <div className="flex-1">
        <p className="font-wide text-sm">{on ? P.onTitle : P.title}</p>
        <p className="mt-1 text-sm text-fg-dim">
          {state === "ios-install" ? P.iosInstall : state === "denied" ? P.denied : state === "unsupported" ? P.unsupported : on ? P.onDesc : P.desc}
        </p>
        {note && <p className="mt-2 text-xs font-medium text-accent">{note}</p>}
      </div>
      {state === "off" && (
        <Button size="sm" icon={null} iconLeft="bell" disabled={busy} onClick={enable}>
          {busy ? P.enabling : P.enable}
        </Button>
      )}
      {on && (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" icon={null} disabled={busy} onClick={test}>
            {P.test}
          </Button>
          <Button size="sm" variant="ghost" icon={null} disabled={busy} onClick={disable}>
            {P.disable}
          </Button>
        </div>
      )}
    </div>
  );
}
