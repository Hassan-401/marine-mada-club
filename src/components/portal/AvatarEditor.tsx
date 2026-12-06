"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeAvatar, setAvatar } from "@/app/actions/profile";
import { PersonPhoto } from "@/components/ui/PersonPhoto";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/dashboard/Toast";
import { useErr } from "@/components/dashboard/useErr";
import { resizeImage } from "@/lib/resizeImage";
import { cn } from "@/lib/cn";
import { tf } from "@/i18n/config";
import { useDict } from "@/i18n/client";

/** Pick → shrink in the browser → upload. Shared by the full editor and the small list button. */
function useAvatarUpload(userId: string, onDone?: (url?: string) => void) {
  const A = useDict().portal.avatar;
  const toast = useToast();
  const errText = useErr();
  const router = useRouter();
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const upload = (file: File) =>
    start(async () => {
      let small: File;
      try {
        small = await resizeImage(file, 512, true);
      } catch {
        return toast({ tone: "error", title: A.badFile });
      }
      const fd = new FormData();
      fd.set("file", small);
      const res = await setAvatar(userId, fd);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? A.badFile });
      toast({ tone: "success", title: A.saved });
      onDone?.(res.avatar);
      router.refresh();
    });
  const remove = () =>
    start(async () => {
      const res = await removeAvatar(userId);
      if (!res.ok) return toast({ tone: "error", title: errText(res.error) ?? A.badFile });
      toast({ tone: "success", title: A.removed });
      onDone?.(undefined);
      router.refresh();
    });

  const picker = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) upload(f);
      }}
    />
  );
  return { pending, pick: () => input.current?.click(), remove, picker };
}

/** "My account" card: the photo with change / remove. */
export function AvatarEditor({ userId, name, avatar }: { userId: string; name: string; avatar?: string }) {
  const A = useDict().portal.avatar;
  const [url, setUrl] = useState(avatar);
  const { pending, pick, remove, picker } = useAvatarUpload(userId, setUrl);
  return (
    <div className="flex flex-wrap items-center gap-5">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name} className="h-24 w-24 rounded-full object-cover" />
      ) : (
        <PersonPhoto name={name} className="h-24 w-24 rounded-full" small />
      )}
      <div className="flex flex-col gap-2">
        <p className="text-sm text-fg-dim">{A.hint}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" iconLeft="camera" icon={null} disabled={pending} onClick={pick}>
            {pending ? A.uploading : url ? A.change : A.add}
          </Button>
          {url && (
            <Button size="sm" variant="ghost" icon={null} disabled={pending} onClick={() => confirm(A.confirmRemove) && remove()}>
              {A.remove}
            </Button>
          )}
        </div>
      </div>
      {picker}
    </div>
  );
}

/** Small camera button in staff lists (the owner sets someone's photo). Shows the current photo when there is one. */
export function AvatarButton({ userId, name, avatar, className }: { userId: string; name: string; avatar?: string; className?: string }) {
  const A = useDict().portal.avatar;
  const { pending, pick, picker } = useAvatarUpload(userId);
  return (
    <>
    <button
      type="button"
      disabled={pending}
      onClick={(e) => {
        e.stopPropagation();
        pick();
      }}
      className={cn("relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full text-mute hover:text-fg disabled:opacity-40", className)}
      aria-label={tf(A.setFor, { name })}
      title={tf(A.setFor, { name })}
    >
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt="" className="h-full w-full object-cover" />
      ) : (
        <Icon name="camera" size={15} />
      )}
    </button>
    {picker}
    </>
  );
}
