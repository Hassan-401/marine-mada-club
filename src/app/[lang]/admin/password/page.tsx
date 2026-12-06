import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireRole } from "@/services/auth";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { ChangePasswordForm } from "@/components/portal/ChangePasswordForm";
import { AvatarEditor } from "@/components/portal/AvatarEditor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).portal.password.pageTitle };
}

export default async function AdminPasswordPage() {
  const [t, session] = await Promise.all([getDict(), requireRole("admin", "coach", "media")]);
  const P = t.portal.password;
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader eyebrow={P.eyebrow} title={P.pageTitle} />
      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <Card title={t.portal.avatar.title} icon="camera">
          <AvatarEditor userId={session.user.id} name={session.user.name} avatar={session.user.avatar} />
        </Card>
        <Card title={P.title} icon="lock">
          <p className="mb-4 text-sm text-fg-dim">{P.desc}</p>
          <ChangePasswordForm phone={session.user.phone} />
        </Card>
      </div>
    </div>
  );
}
