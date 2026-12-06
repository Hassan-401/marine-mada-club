"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type DragEvent } from "react";
import type { MediaItem } from "@/types/domain";
import { deleteMedia, setMediaVisibility } from "@/app/actions/admin";
import { useToast } from "@/components/dashboard/Toast";
import { Drawer, ConfirmDialog } from "@/components/dashboard/Drawer";
import { EntityForm, type FormValues } from "@/components/dashboard/EntityForm";
import { MediaCard } from "@/components/media/MediaCard";
import { Lightbox } from "@/components/media/Lightbox";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";
import { useErr } from "@/components/dashboard/useErr";

type Opt = { id: string; label: string };
type UploadResult = { ok: true; item: MediaItem } | { ok: false; error?: string; errors?: Record<string, string> };

export function MediaLibrary({ items: initial, players, teams }: { items: MediaItem[]; players: Opt[]; teams: Opt[] }) {
  const t = useDict();
  const errText = useErr();
  const M = t.admin.media;
  const [items, setItems] = useState(initial);
  const [vis, setVis] = useState<"all" | "public" | "private">("all");
  const [open, setOpen] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [drag, setDrag] = useState(false);
  const [form, setForm] = useState<FormValues>({ title: "", category: "training", visibility: "private", playerIds: [], teamId: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [del, setDel] = useState<MediaItem | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => files.forEach((f) => URL.revokeObjectURL(f.url)), [files]);

  const shown = useMemo(() => (vis === "all" ? items : items.filter((i) => i.visibility === vis)), [items, vis]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = Array.from(list)
      .filter((f) => /^(image|video)\//.test(f.type))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    setFiles((f) => [...f, ...next]);
    if (!form.title && next[0]) setForm((v) => ({ ...v, title: next[0].file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ") }));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    addFiles(e.dataTransfer.files);
  };

  /** Uploads go one file per request to /api/admin/media (streamed into R2). */
  const submit = () =>
    start(async () => {
      if (!files.length) return setErrors({ files: "files" });
      if (form.visibility === "private" && !(form.playerIds as string[]).length && !form.teamId) return setErrors({ playerIds: "privateLink" });
      setErrors({});
      const added: MediaItem[] = [];
      for (const f of files) {
        const body = new FormData();
        body.set("file", f.file);
        body.set("title", files.length > 1 ? `${form.title} ${added.length + 1}` : (form.title as string));
        body.set("category", form.category as string);
        body.set("visibility", form.visibility as string);
        body.set("teamId", (form.teamId as string) || "");
        body.set("playerIds", JSON.stringify(form.playerIds));
        body.set("orientation", await orientationOf(f.file, f.url));
        const res: UploadResult = await fetch("/api/admin/media", { method: "POST", body })
          .then((r) => r.json() as Promise<UploadResult>)
          .catch((): UploadResult => ({ ok: false, error: "uploadFailed" }));
        if (!res.ok) {
          setErrors(res.errors ?? {});
          if (added.length) setItems((it) => [...added, ...it]);
          return toast({ tone: "error", title: errText(res.errors?.files ?? res.errors?.playerIds ?? res.error) ?? M.check, body: f.file.name });
        }
        added.push(res.item);
      }
      setItems((it) => [...added, ...it]);
      toast({ tone: "success", title: tf(M.uploaded, { n: added.length }), body: form.visibility === "private" ? M.privateBody : M.publicBody });
      setFiles([]);
      setForm({ title: "", category: "training", visibility: "private", playerIds: [], teamId: "" });
      setUploading(false);
    });

  const toggleVisibility = (m: MediaItem) => {
    if (m.visibility === "public" && m.playerIds.length === 0 && !m.teamId) {
      toast({ tone: "error", title: M.linkFirst });
      return;
    }
    const next = m.visibility === "public" ? "private" : "public";
    start(async () => {
      const res = await setMediaVisibility(m.id, next);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.errors.couldNotUpdate });
      setItems((it) => it.map((x) => (x.id === m.id ? { ...x, visibility: next } : x)));
      toast({ tone: "success", title: next === "private" ? M.nowPrivate : M.nowPublic, body: m.title });
    });
  };

  return (
    <>
      <div data-dash className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex border border-fg/15 p-1" role="tablist" aria-label={M.visibility}>
          {(["all", "public", "private"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={vis === v} onClick={() => setVis(v)} className={cn("flex items-center gap-2 px-4 py-2 text-xs font-medium", vis === v ? "bg-fg text-paper-950" : "text-fg-dim")}>
              {v === "private" && <Icon name="lock" size={12} />}
              {v === "all" ? M.all : t.enums.visibility[v]} <span className="opacity-50">{v === "all" ? items.length : items.filter((i) => i.visibility === v).length}</span>
            </button>
          ))}
        </div>
        <Button iconLeft="upload" onClick={() => setUploading(true)}>
          {M.upload}
        </Button>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((m, i) => (
          <li key={m.id} data-dash className="group/m relative">
            <MediaCard item={m} onOpen={() => setOpen(i)} className="aspect-square" lockBadge={m.visibility === "private"} sizes="20vw" />
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="truncate text-xs text-mute">{m.playerIds.length ? tf(M.players, { n: m.playerIds.length }) : m.teamId ? teams.find((tm) => tm.id === m.teamId)?.label : M.academy}</span>
              <span className="flex gap-1">
                <button type="button" onClick={() => toggleVisibility(m)} className="grid h-7 w-7 place-items-center text-mute hover:text-fg" aria-label={m.visibility === "public" ? M.makePrivate : M.makePublic} title={m.visibility === "public" ? M.makePrivate : M.makePublic}>
                  <Icon name={m.visibility === "public" ? "globe" : "lock"} size={14} />
                </button>
                <button type="button" onClick={() => setDel(m)} className="grid h-7 w-7 place-items-center text-mute hover:text-absent" aria-label={t.dash.delete} title={t.dash.delete}>
                  <Icon name="trash" size={14} />
                </button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <Lightbox items={shown} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />

      <Drawer
        open={uploading}
        onClose={() => setUploading(false)}
        wide
        title={M.upload}
        subtitle={M.subtitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setUploading(false)}>
              {t.dash.cancel}
            </Button>
            <Button onClick={submit} disabled={pending || !files.length} icon="upload">
              {pending ? M.uploading : tf(M.uploadN, { n: files.length || "" })}
            </Button>
          </>
        }
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          className={cn("mb-6 flex flex-col items-center justify-center gap-3 border-2 border-dashed px-6 py-10 text-center transition-colors", drag ? "border-accent bg-accent/5" : "border-fg/20")}
        >
          <Icon name="upload" size={28} className="text-accent" />
          <p className="text-sm">{M.drag}</p>
          <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
            {M.browse}
          </Button>
          <input ref={input} type="file" multiple accept="image/*,video/*" className="sr-only" onChange={(e) => addFiles(e.target.files)} aria-label={M.choose} />
          {errors.files && <p className="text-xs text-absent">{errText(errors.files)}</p>}
        </div>
        {files.length > 0 && (
          <ul className="mb-6 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {files.map((f, i) => (
              <li key={f.url} className="relative aspect-square overflow-hidden bg-paper-800">
                {f.file.type.startsWith("video") ? (
                  <video src={f.url} muted className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <img src={f.url} alt="" className="h-full w-full object-cover" />
                )}
                <button type="button" onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))} className="absolute end-1 top-1 grid h-6 w-6 place-items-center bg-paper-950/80" aria-label={tf(t.dash.removeItem, { name: f.file.name })}>
                  <Icon name="close" size={12} />
                </button>
                <span className="absolute inset-x-0 bottom-0 truncate bg-paper-950/80 px-1.5 py-0.5 font-mono text-xs">{(f.file.size / 1024 / 1024).toFixed(1)} MB</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mb-6 grid grid-cols-2 gap-2" role="radiogroup" aria-label={M.visibility}>
          {(["public", "private"] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={form.visibility === v} onClick={() => setForm((f) => ({ ...f, visibility: v }))} className={cn("flex items-start gap-3 border p-4 text-start", form.visibility === v ? "border-accent bg-accent/[0.06]" : "border-fg/15")}>
              <Icon name={v === "public" ? "globe" : "lock"} size={18} className="mt-0.5 text-accent" />
              <span>
                <span className="block font-wide text-sm capitalize">{t.enums.visibility[v]}</span>
                <span className="block text-xs text-mute">{v === "public" ? M.publicHint : M.privateHint}</span>
              </span>
            </button>
          ))}
        </div>
        <EntityForm
          id="media-form"
          values={form}
          onChange={setForm}
          errors={errors}
          fields={[
            { name: "title", label: M.title, type: "text", required: true, span: 2 },
            { name: "category", label: t.admin.f.category, type: "select", required: true, options: (["matchday", "training", "tournaments", "behind-the-scenes"] as const).map((c) => ({ value: c, label: t.enums.mediaCategory[c] })) },
            { name: "teamId", label: M.teamOpt, type: "select", options: teams.map((tm) => ({ value: tm.id, label: tm.label })) },
            { name: "playerIds", label: M.link, type: "multiselect", options: players.map((p) => ({ value: p.id, label: p.label })), span: 2, hint: form.visibility === "private" ? M.linkRequired : M.optional },
          ]}
        />
      </Drawer>
      <ConfirmDialog
        open={!!del}
        title={M.deleteTitle}
        body={M.deleteBody}
        onCancel={() => setDel(null)}
        onConfirm={() =>
          start(async () => {
            const target = del!;
            setDel(null);
            const res = await deleteMedia(target.id);
            if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.couldNotDelete });
            setItems((it) => it.filter((x) => x.id !== target.id));
            toast({ tone: "success", title: M.deleted });
          })
        }
      />
    </>
  );
}

/** Orientation from the file's pixel size (used for gallery layout). */
async function orientationOf(file: File, url: string): Promise<string> {
  const size = await new Promise<{ w: number; h: number } | null>((resolve) => {
    if (file.type.startsWith("video")) {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => resolve({ w: v.videoWidth, h: v.videoHeight });
      v.onerror = () => resolve(null);
      v.src = url;
    } else {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve(null);
      img.src = url;
    }
  });
  if (!size || !size.w || !size.h) return "landscape";
  const r = size.w / size.h;
  return r > 1.15 ? "landscape" : r < 0.87 ? "portrait" : "square";
}
