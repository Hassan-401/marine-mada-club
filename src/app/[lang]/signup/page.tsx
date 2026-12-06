import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/AuthShell";
import { SignupForm } from "@/components/forms/SignupForm";
import { QuickJoin } from "@/components/forms/QuickJoin";
import { readSession } from "@/services/auth";
import { localePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.signup.metaTitle, robots: { index: false, follow: false } };
}

export default async function SignupPage() {
  const [{ locale, t }, session] = await Promise.all([getI18n(), readSession()]);
  if (session) redirect(localePath(locale, "/"));
  const S = t.signup;
  return (
    <AuthShell eyebrow={S.eyebrow} title={S.title} lead={S.lead}>
      <SignupForm />
      <QuickJoin floating={false} />
    </AuthShell>
  );
}
