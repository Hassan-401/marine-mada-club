"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteActivity, deleteActivityBooking, saveActivity, setActivityBookingStatus } from "@/app/actions/club";
import { Card, Empty } from "@/components/dashboard/ui";
import { DataTable, StatusPill } from "@/components/dashboard/DataTable";
import { useToast } from "@/components/dashboard/Toast";
import { useErr } from "@/components/dashboard/useErr";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Icon } from "@/components/ui/Icon";
import { Crest } from "@/components/ui/Logo";
import { resizeImage } from "@/lib/resizeImage";
import { formatPhone, intlPhone } from "@/lib/phone";
import { timeAgo } from "@/lib/time";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";

type Activity = { id: string; name: string; schedule: string; image?: string; sortOrder: number };
type Booking = { id: string; activity: string; name: string; phone: string; role: string; status: "new" | "contacted" | "closed"; createdAt: string };
type Draft = { id?: string; name: string; schedule: string; sortOrder: string; file?: File; preview?: string };

/** Admin → Other activities. The owner edits the activities; the owner and office follow the bookings up. */
export function ActivitiesBoard({ activities, bookings, canEdit }: { activities: Activity[]; bookings: Booking[]; canEdit: boolean }) {
  const t = useDict();
  const A = t.admin.activities;
  const locale = useLocale();
  const toast = useToast();
  const errText = useErr();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileInput = useRef<HTMLInputElement>(null);

  const open = (a?: Activity) => {
    setErrors({});
    setDraft(a ? { id: a.id, name: a.name, schedule: a.schedule, sortOrder: String(a.sortOrder), preview: a.image } : { name: "", schedule: "", sortOrder: String(activities.length + 1) });
  };

  const save = () =>
    draft &&
    start(async () => {
      const fd = new FormData();
      fd.set("name", draft.name);
      fd.set("schedule", draft.schedule);
      fd.set("sortOrder", draft.sortOrder);
      if (draft.file) fd.set("file", draft.file);
      const res = await saveActivity(fd, draft.id);
      if (!res.ok) {
        if (res.errors) setErrors(res.errors);
        return toast({ tone: "error", title: errText(res.error ?? res.errors?.file) ?? t.dash.fixFields });
      }
      setDraft(null);
      toast({ tone: "success", title: A.saved });
      router.refresh();
    });

  const pick = async (f: File) => {
    try {
      const small = await resizeImage(f, 1200);
      setDraft((d) => d && { ...d, file: small, preview: URL.createObjectURL(small) });
    } catch {
      toast({ tone: "error", title: t.portal.avatar.badFile });
    }
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? t.dash.errors.couldNotUpdate });
      router.refresh();
    });

  const err = (k: string) => errText(errors[k]);
  const statusTone = { new: "new", contacted: "contacted", closed: "finished" } as const;

  return (
    <div className="flex flex-col gap-6">
      <Card title={A.listTitle} icon="star" action={canEdit && !draft && <Button size="sm" iconLeft="plus" icon={null} onClick={() => open()}>{A.add}</Button>}>
        {!canEdit && <p className="mb-4 text-sm text-mute">{A.ownerOnly}</p>}
        {draft && (
          <form
            className="mb-6 grid gap-4 border border-fg/10 bg-paper-850 p-4 sm:grid-cols-[180px_1fr]"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => fileInput.current?.click()} className="relative grid aspect-[4/3] place-items-center overflow-hidden border border-dashed border-fg/25 bg-paper-900 text-xs text-mute hover:border-fg/50">
                {draft.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={draft.preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1">
                    <Icon name="camera" size={18} />
                    {A.image}
                  </span>
                )}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void pick(f);
                }}
              />
              {err("file") && <p className="text-xs text-absent">{err("file")}</p>}
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
              <Field id="act-name" label={A.name} error={err("name")} required>
                <Input id="act-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={!!errors.name} autoFocus />
              </Field>
              <Field id="act-order" label={A.order}>
                <Input id="act-order" type="number" min={0} max={999} dir="ltr" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })} />
              </Field>
              <Field id="act-schedule" label={A.schedule} hint={A.scheduleHint} error={err("schedule")} required className="sm:col-span-2">
                <Textarea id="act-schedule" value={draft.schedule} onChange={(e) => setDraft({ ...draft, schedule: e.target.value })} invalid={!!errors.schedule} className="min-h-20" />
              </Field>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" size="sm" icon="check" disabled={pending}>
                  {pending ? t.dash.saving : t.dash.save}
                </Button>
                <Button type="button" size="sm" variant="ghost" icon={null} onClick={() => setDraft(null)}>
                  {t.dash.cancel}
                </Button>
              </div>
            </div>
          </form>
        )}
        {activities.length === 0 ? (
          <Empty icon="star" title={A.empty} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {activities.map((a) => (
              <li key={a.id} className="flex flex-col border border-fg/10">
                <div className="aspect-[4/3] overflow-hidden bg-maroon">
                  {a.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <Crest className="h-1/2 opacity-30" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="font-semibold">{a.name}</p>
                  <p className="mt-1 whitespace-pre-line text-xs text-fg-dim">{a.schedule}</p>
                  {canEdit && (
                    <span className="mt-auto flex justify-end gap-1 pt-2">
                      <button type="button" onClick={() => open(a)} className="grid h-8 w-8 place-items-center text-mute hover:text-fg" aria-label={tf(A.editOne, { name: a.name })}>
                        <Icon name="edit" size={14} />
                      </button>
                      <button type="button" disabled={pending} onClick={() => confirm(tf(A.confirmDelete, { name: a.name })) && run(() => deleteActivity(a.id))} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={tf(A.deleteOne, { name: a.name })}>
                        <Icon name="trash" size={14} />
                      </button>
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-fg-dim">
          <Icon name="flag" size={15} className="text-accent" /> {A.bookingsTitle}
        </h2>
        <DataTable
          rows={bookings}
          search={(r) => `${r.name} ${r.phone} ${r.activity}`}
          filters={[
            { key: "status", label: A.status, options: (["new", "contacted", "closed"] as const).map((s) => ({ value: s, label: A.statuses[s] })), test: (r, v) => r.status === v },
            { key: "activity", label: A.activity, options: activities.map((a) => ({ value: a.name, label: a.name })), test: (r, v) => r.activity === v },
          ]}
          columns={[
            {
              key: "name",
              header: A.member,
              primary: true,
              sort: (r) => r.name,
              cell: (r) => (
                <span>
                  <span className="block">{r.name}</span>
                  <span className="block text-xs text-mute">{A.roles[r.role as "player"] ?? r.role}</span>
                </span>
              ),
            },
            { key: "activity", header: A.activity, sort: (r) => r.activity, cell: (r) => r.activity },
            {
              key: "phone",
              header: A.phone,
              cell: (r) => (
                <a href={`tel:${intlPhone(r.phone)}`} className="font-mono text-xs hover:text-accent" dir="ltr" onClick={(e) => e.stopPropagation()}>
                  {formatPhone(r.phone)}
                </a>
              ),
            },
            { key: "when", header: A.when, sort: (r) => r.createdAt, cell: (r) => <span className="text-xs text-mute">{timeAgo(r.createdAt, locale)}</span>, hideOnMobile: true },
            {
              key: "status",
              header: A.status,
              cell: (r) => (
                <span className="flex items-center gap-2">
                  <StatusPill status={statusTone[r.status]} label={A.statuses[r.status]} />
                  <Select aria-label={A.status} value={r.status} disabled={pending} onChange={(e) => run(() => setActivityBookingStatus(r.id, e.target.value))} className="h-8 w-auto py-0 text-xs">
                    {(["new", "contacted", "closed"] as const).map((s) => (
                      <option key={s} value={s}>
                        {A.statuses[s]}
                      </option>
                    ))}
                  </Select>
                  <button type="button" disabled={pending} onClick={() => confirm(A.confirmDeleteBooking) && run(() => deleteActivityBooking(r.id))} className="grid h-8 w-8 place-items-center text-mute hover:text-absent" aria-label={A.deleteBooking}>
                    <Icon name="trash" size={14} />
                  </button>
                </span>
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
