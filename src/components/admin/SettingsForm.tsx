"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/i18n/Link";
import { saveSiteSettings } from "@/app/actions/settings";
import type { SiteSettings } from "@/services/settings";
import { Card } from "@/components/dashboard/ui";
import { useToast } from "@/components/dashboard/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Form";
import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

type VideoOpt = { id: string; title: string; src: string; poster?: string };

/** Admin → Site settings: the intro video and the club's location. */
export function SettingsForm({ initial, videos, defaultVideo }: { initial: SiteSettings; videos: VideoOpt[]; defaultVideo: { src: string; poster?: string } }) {
  const t = useDict();
  const S = t.admin.settings;
  const toast = useToast();
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const set = <K extends keyof SiteSettings>(k: K, val: SiteSettings[K]) => setV((x) => ({ ...x, [k]: val }));
  const chosen = videos.find((x) => x.id === v.introVideo) ?? { ...defaultVideo, title: S.defaultVideo };

  const save = () =>
    start(async () => {
      const res = await saveSiteSettings(v);
      if (!res.ok) return toast({ tone: "error", title: t.dash.errors.couldNotUpdate });
      toast({ tone: "success", title: S.saved });
      router.refresh();
    });

  const mapSrc = v.mapQuery || v.addressAr || v.addressEn;
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title={S.videoTitle} icon="play">
        <p className="mb-4 text-sm text-fg-dim">{S.videoDesc}</p>
        <Field id="introVideo" label={S.video}>
          <Select id="introVideo" value={v.introVideo} onChange={(e) => set("introVideo", e.target.value)}>
            <option value="">{S.defaultVideo}</option>
            {videos.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </Select>
        </Field>
        <video key={chosen.src} src={chosen.src} poster={chosen.poster} controls preload="metadata" className="mt-4 max-h-72 w-full rounded-lg bg-black object-contain" />
        <p className="mt-3 text-xs text-mute">
          {S.uploadHint}{" "}
          <Link href="/admin/media" className="font-medium text-accent underline-offset-4 hover:underline">
            {S.uploadLink}
          </Link>
        </p>
      </Card>

      <Card title={S.locationTitle} icon="pin">
        <p className="mb-4 text-sm text-fg-dim">{S.locationDesc}</p>
        <div className="grid gap-4">
          <Field id="addressAr" label={S.addressAr}>
            <Input id="addressAr" dir="rtl" value={v.addressAr} onChange={(e) => set("addressAr", e.target.value)} maxLength={200} />
          </Field>
          <Field id="addressEn" label={S.addressEn}>
            <Input id="addressEn" dir="ltr" value={v.addressEn} onChange={(e) => set("addressEn", e.target.value)} maxLength={200} />
          </Field>
          <Field id="mapQuery" label={S.map} hint={S.mapHint}>
            <Input id="mapQuery" dir="ltr" value={v.mapQuery} onChange={(e) => set("mapQuery", e.target.value)} maxLength={300} placeholder="31.2001, 29.9187" />
          </Field>
        </div>
        <div className={cn("relative mt-4 overflow-hidden rounded-lg bg-paper-850", mapSrc ? "h-56" : "grid h-20 place-items-center")}>
          {mapSrc ? (
            <iframe title={S.map} src={`https://www.google.com/maps?q=${encodeURIComponent(mapSrc)}&z=16&output=embed`} loading="lazy" className="absolute inset-0 h-full w-full" />
          ) : (
            <p className="text-xs text-mute">{S.noLocation}</p>
          )}
        </div>
      </Card>

      <div className="xl:col-span-2">
        <Button onClick={save} disabled={pending} iconLeft="check" icon={null}>
          {pending ? t.dash.saving : t.dash.save}
        </Button>
      </div>
    </div>
  );
}
