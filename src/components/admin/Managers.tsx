"use client";

import { useState } from "react";
import { ResourceManager } from "@/components/dashboard/ResourceManager";
import { CredentialsDialog, type Credentials } from "@/components/admin/Credentials";
import { AvatarButton } from "@/components/portal/AvatarEditor";
import { StatusPill } from "@/components/dashboard/DataTable";
import { Img } from "@/components/ui/Img";
import { fmtDate } from "@/lib/time";
import { tf } from "@/i18n/config";
import { useDict, useLocale } from "@/i18n/client";
import { formatPhone, intlPhone, normalizePhone } from "@/lib/phone";

type Opt = { id: string; label: string };
const opts = (xs: Opt[]) => xs.map((x) => ({ value: x.id, label: x.label }));
const labels = (xs: Opt[], ids: string[]) => xs.filter((x) => ids.includes(x.id)).map((x) => x.label);

/* ── Guardians (contact records — players sign in, not parents) ── */

export type ParentRow = { id: string; name: string; email: string; phone: string; relationship: string; playerIds: string[]; joinedAt: string };

export function ParentsManager({ rows, players }: { rows: ParentRow[]; players: Opt[] }) {
  const t = useDict();
  const F = t.admin.f;
  const REL = (["Father", "Mother", "Guardian"] as const).map((x) => ({ value: x, label: t.enums.relationship[x] }));
  return (
    <ResourceManager<ParentRow>
      entity="parent"
      noun={t.admin.nouns.parent}
      initial={rows}
      search={(r) => `${r.name} ${r.email} ${r.phone} ${labels(players, r.playerIds).join(" ")}`}
      columns={[
        {
          key: "name",
          header: F.parent,
          primary: true,
          sort: (r) => r.name,
          cell: (r) => (
            <span>
              <span className="block">{r.name}</span>
              <span className="block text-xs text-mute">{t.enums.relationship[r.relationship as "Father"] ?? r.relationship}</span>
            </span>
          ),
        },
        {
          key: "phone",
          header: F.phone,
          cell: (r) => (
            <a href={`tel:${intlPhone(r.phone)}`} className="font-mono text-xs hover:text-accent" dir="ltr">
              {formatPhone(r.phone)}
            </a>
          ),
        },
        { key: "email", header: F.email, cell: (r) => <span className="text-fg-dim">{r.email || "—"}</span>, hideOnMobile: true },
        {
          key: "kids",
          header: F.linkedPlayers,
          cell: (r) => (
            <span className="flex flex-wrap gap-1">
              {labels(players, r.playerIds).map((n) => (
                <span key={n} className="bg-fg/[0.06] px-1.5 py-0.5 text-xs">
                  {n}
                </span>
              ))}
            </span>
          ),
        },
      ]}
      fields={[
        { name: "name", label: F.fullName, type: "text", required: true, span: 2 },
        { name: "phone", label: F.mobile, type: "tel", required: true },
        { name: "email", label: F.emailOptional, type: "email" },
        { name: "relationship", label: F.relationship, type: "select", required: true, options: REL },
        { name: "playerIds", label: F.linkedChildren, type: "multiselect", options: opts(players), span: 2, hint: F.linkedChildrenHint },
      ]}
      toForm={(r) => ({ name: r?.name ?? "", email: r?.email ?? "", phone: r?.phone ?? "", relationship: r?.relationship ?? "", playerIds: r?.playerIds ?? [] })}
      fromForm={(v, id, prev) => ({
        id,
        name: v.name as string,
        email: v.email as string,
        phone: normalizePhone(v.phone) ?? (v.phone as string),
        relationship: v.relationship as string,
        playerIds: v.playerIds as string[],
        joinedAt: prev?.joinedAt ?? new Date().toISOString().slice(0, 10),
      })}
    />
  );
}

/* ── Coaches ──────────────────────────────────────────────────── */

export type CoachRow = { id: string; userId: string; avatar?: string; name: string; title: string; phone: string; email: string; photo: string; yearsExperience: number; licenses: string[]; teamIds: string[] };

export function CoachesManager({ rows, teams }: { rows: CoachRow[]; teams: Opt[] }) {
  const t = useDict();
  const F = t.admin.f;
  const [creds, setCreds] = useState<Credentials>(null);
  return (
    <>
      <ResourceManager<CoachRow>
        entity="coach"
        noun={t.admin.nouns.coach}
        initial={rows}
        extraActions={(r) => (r.userId ? <AvatarButton userId={r.userId} name={r.name} avatar={r.avatar} /> : null)}
        onSaved={(r, _res, _isNew, v) => v.password && setCreds({ name: r.name, phone: r.phone, password: v.password as string })}
        search={(r) => `${r.name} ${r.title} ${r.licenses.join(" ")}`}
        columns={[
          {
            key: "name",
            header: F.coach,
            primary: true,
            sort: (r) => r.name,
            cell: (r) => (
              <span className="flex items-center gap-3">
                {r.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : r.photo ? (
                  <Img slug={r.photo} alt="" sizes="40px" className="h-10 w-10 shrink-0" position="center 20%" />
                ) : (
                  <span className="h-10 w-10 bg-maroon" />
                )}
                <span>
                  <span className="block">{r.name}</span>
                  <span className="block text-xs text-mute">{r.title}</span>
                </span>
              </span>
            ),
          },
          { key: "lic", header: F.certifications, cell: (r) => <span className="text-fg-dim">{r.licenses.join(" · ")}</span>, hideOnMobile: true },
          { key: "exp", header: F.experience, sort: (r) => r.yearsExperience, cell: (r) => <span className="font-mono">{tf(F.yrs, { n: r.yearsExperience })}</span> },
          { key: "teams", header: F.teams, cell: (r) => <span className="font-mono text-xs">{labels(teams, r.teamIds).join("، ") || "—"}</span> },
        ]}
        fields={[
          { name: "name", label: F.fullName, type: "text", required: true },
          { name: "title", label: F.roleTitle, type: "text", required: true },
          { name: "phone", label: F.phoneLogin, type: "tel", required: true },
          { name: "email", label: F.emailOptional, type: "email" },
          { name: "yearsExperience", label: F.years, type: "number", required: true, min: 0, max: 60 },
          { name: "licenses", label: F.certifications, type: "tags", required: true, span: 2, placeholder: F.licensesPh },
          { name: "teamIds", label: F.assignedTeams, type: "multiselect", options: opts(teams), span: 2 },
          { name: "password", label: F.password, type: "password", span: 2, hint: F.passwordHint },
        ]}
        toForm={(r) => ({
          password: "",
          name: r?.name ?? "",
          title: r?.title ?? "",
          phone: r?.phone ?? "",
          email: r?.email ?? "",
          yearsExperience: r ? String(r.yearsExperience) : "",
          licenses: r?.licenses ?? [],
          teamIds: r?.teamIds ?? [],
        })}
        fromForm={(v, id, prev) => ({
          id,
          name: v.name as string,
          title: v.title as string,
          phone: normalizePhone(v.phone) ?? (v.phone as string),
          email: v.email as string,
          userId: prev?.userId ?? "",
          avatar: prev?.avatar,
          photo: prev?.photo ?? "",
          yearsExperience: Number(v.yearsExperience),
          licenses: v.licenses as string[],
          teamIds: v.teamIds as string[],
        })}
      />
      <CredentialsDialog creds={creds} onClose={() => setCreds(null)} />
    </>
  );
}

/* ── Teams ────────────────────────────────────────────────────── */

export type TeamRow = { id: string; name: string; ageGroup: string; headCoachId: string; formation: string; players: number; sessionsPerWeek: number; color: string };

export function TeamsManager({ rows, coaches }: { rows: TeamRow[]; coaches: Opt[] }) {
  const t = useDict();
  const F = t.admin.f;
  return (
    <ResourceManager<TeamRow>
      entity="team"
      noun={t.admin.nouns.team}
      initial={rows}
      canDelete={false}
      columns={[
        {
          key: "name",
          header: F.team,
          primary: true,
          sort: (r) => r.ageGroup,
          cell: (r) => (
            <span className="flex items-center gap-3">
              <span className="grid h-10 w-12 place-items-center font-display text-lg" style={{ background: r.color + "1f", color: r.color }}>
                {r.ageGroup}
              </span>
              {r.name}
            </span>
          ),
        },
        { key: "coach", header: F.headCoach, cell: (r) => coaches.find((c) => c.id === r.headCoachId)?.label ?? "—" },
        { key: "players", header: F.players, sort: (r) => r.players, cell: (r) => <span className="font-mono">{r.players}</span> },
        { key: "sessions", header: F.sessionsWk, cell: (r) => <span className="font-mono">{r.sessionsPerWeek}</span> },
        {
          key: "formation",
          header: F.formation,
          cell: (r) => (
            <span className="font-mono" dir="ltr">
              {r.formation}
            </span>
          ),
        },
      ]}
      fields={[
        { name: "name", label: F.teamName, type: "text", required: true },
        { name: "ageGroup", label: F.ageGroup, type: "text", required: true, placeholder: "2013–15" },
        { name: "headCoachId", label: F.headCoach, type: "select", required: true, options: opts(coaches) },
        { name: "formation", label: F.formation, type: "text", hint: F.formationHint },
      ]}
      toForm={(r) => ({ name: r?.name ?? "", ageGroup: r?.ageGroup ?? "", headCoachId: r?.headCoachId ?? "", formation: r?.formation ?? "" })}
      fromForm={(v, id, prev) => ({
        id,
        name: v.name as string,
        ageGroup: v.ageGroup as string,
        headCoachId: v.headCoachId as string,
        formation: v.formation as string,
        players: prev?.players ?? 0,
        sessionsPerWeek: prev?.sessionsPerWeek ?? 0,
        color: prev?.color ?? "#b48a4c",
      })}
    />
  );
}

/* ── Tournaments ──────────────────────────────────────────────── */

/** `result` is display text (localised); `resultKey` is the stable English value used for colour and the form. */
export type TournamentRow = { id: string; name: string; startDate: string; endDate: string; location: string; teamIds: string[]; result: string; resultKey?: string; summary: string };

export function TournamentsManager({ rows, teams }: { rows: TournamentRow[]; teams: Opt[] }) {
  const t = useDict();
  const locale = useLocale();
  const F = t.admin.f;
  const RES = ["Upcoming", "Champions", "Runners-up", "Semi-final", "Quarter-final", "Group stage"];
  const resKey = (r: TournamentRow) => r.resultKey ?? r.result;
  return (
    <ResourceManager<TournamentRow>
      entity="tournament"
      noun={t.admin.nouns.tournament}
      initial={rows}
      search={(r) => `${r.name} ${r.location}`}
      columns={[
        {
          key: "name",
          header: F.tournament,
          primary: true,
          sort: (r) => r.startDate,
          cell: (r) => (
            <span>
              <span className="block">{r.name}</span>
              <span className="block text-xs text-mute">{r.location}</span>
            </span>
          ),
        },
        { key: "dates", header: F.dates, sort: (r) => r.startDate, cell: (r) => <span className="font-mono text-xs">{`${fmtDate(r.startDate, locale)} – ${fmtDate(r.endDate, locale)}`}</span> },
        { key: "teams", header: F.teams, cell: (r) => <span className="font-mono text-xs">{labels(teams, r.teamIds).join("، ")}</span> },
        {
          key: "result",
          header: F.result,
          cell: (r) => <StatusPill status={resKey(r) === "Upcoming" ? "upcoming" : resKey(r) === "Champions" ? "accepted" : "finished"} label={t.admin.results[resKey(r)] ?? r.result} />,
        },
      ]}
      fields={[
        { name: "name", label: F.tournamentName, type: "text", required: true, span: 2 },
        { name: "startDate", label: F.startDate, type: "date", required: true },
        { name: "endDate", label: F.endDate, type: "date", required: true },
        { name: "location", label: F.location, type: "text", required: true, span: 2 },
        { name: "teamIds", label: F.participating, type: "multiselect", required: true, options: opts(teams), span: 2 },
        { name: "result", label: F.result, type: "select", options: RES.map((x) => ({ value: x, label: t.admin.results[x] })) },
        { name: "summary", label: F.summaryWeb, type: "textarea", span: 2 },
      ]}
      toForm={(r) => ({
        name: r?.name ?? "",
        startDate: r?.startDate ?? "",
        endDate: r?.endDate ?? "",
        location: r?.location ?? "",
        teamIds: r?.teamIds ?? [],
        result: r ? resKey(r) : "Upcoming",
        summary: r?.summary ?? "",
      })}
      fromForm={(v, id) => ({
        id,
        name: v.name as string,
        startDate: v.startDate as string,
        endDate: v.endDate as string,
        location: v.location as string,
        teamIds: v.teamIds as string[],
        result: t.admin.results[(v.result as string) || "Upcoming"],
        resultKey: (v.result as string) || "Upcoming",
        summary: v.summary as string,
      })}
    />
  );
}

/* ── News ─────────────────────────────────────────────────────── */

export type NewsRow = { id: string; slug: string; title: string; category: string; excerpt: string; body: string; date: string; status: string };

export function NewsManager({ rows }: { rows: NewsRow[] }) {
  const t = useDict();
  const locale = useLocale();
  const F = t.admin.f;
  const CATS = (["Tournament", "Match Report", "Academy", "Achievement", "Event"] as const).map((x) => ({ value: x, label: t.enums.newsCategory[x] }));
  const cat = (c: string) => t.enums.newsCategory[c as "Event"] ?? c;
  return (
    <ResourceManager<NewsRow>
      entity="news"
      noun={t.admin.nouns.article}
      initial={rows}
      search={(r) => `${r.title} ${r.category}`}
      filters={[{ key: "cat", label: F.category, options: CATS, test: (r, v) => r.category === v }]}
      extraActions={(r) => (
        <a
          href={`${locale === "ar" ? "" : "/en"}/news/${r.slug}`}
          target="_blank"
          rel="noreferrer"
          className="grid h-8 w-8 place-items-center text-mute hover:text-fg"
          aria-label={F.viewSite}
          title={F.viewSite}
        >
          ↗
        </a>
      )}
      columns={[
        { key: "title", header: F.headline, primary: true, sort: (r) => r.title, cell: (r) => <span className="line-clamp-2">{r.title}</span> },
        { key: "cat", header: F.category, cell: (r) => <span className="font-mono text-xs">{cat(r.category)}</span> },
        { key: "date", header: F.published, sort: (r) => r.date, cell: (r) => <span className="font-mono text-xs">{fmtDate(r.date, locale)}</span> },
      ]}
      fields={[
        { name: "title", label: F.headline, type: "text", required: true, span: 2 },
        { name: "category", label: F.category, type: "select", required: true, options: CATS },
        { name: "excerpt", label: F.excerpt, type: "textarea", required: true, span: 2 },
        { name: "body", label: F.article, type: "textarea", required: true, span: 2, hint: F.articleHint },
      ]}
      toForm={(r) => ({ title: r?.title ?? "", category: r?.category ?? "", excerpt: r?.excerpt ?? "", body: r?.body ?? "" })}
      fromForm={(v, id, prev) => {
        const title = v.title as string;
        return {
          id,
          slug:
            prev?.slug ??
            title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .slice(0, 60),
          title,
          category: v.category as string,
          excerpt: v.excerpt as string,
          body: v.body as string,
          date: prev?.date ?? new Date().toISOString().slice(0, 10),
          status: "published",
        };
      }}
    />
  );
}

/* ── Administrative staff (shown on the website, no login) ─────── */

export type StaffRow = { id: string; name: string; title: string; phone: string; departmentId: string; sortOrder: number };

export function StaffManager({ rows, departments }: { rows: StaffRow[]; departments: Opt[] }) {
  const t = useDict();
  const F = t.admin.f;
  const deptName = (id: string) => departments.find((d) => d.id === id)?.label ?? "—";
  return (
    <ResourceManager<StaffRow>
      entity="staff"
      noun={t.admin.nouns.staff}
      initial={rows}
      search={(r) => `${r.name} ${r.title} ${r.phone} ${deptName(r.departmentId)}`}
      filters={[{ key: "dept", label: F.department, options: opts(departments), test: (r, v) => r.departmentId === v }]}
      columns={[
        { key: "name", header: F.fullName, primary: true, sort: (r) => r.name, cell: (r) => r.name },
        { key: "title", header: F.roleTitle, cell: (r) => <span className="text-fg-dim">{r.title}</span> },
        { key: "dept", header: F.department, sort: (r) => `${deptName(r.departmentId)} ${String(r.sortOrder).padStart(3, "0")}`, cell: (r) => deptName(r.departmentId) },
        {
          key: "phone",
          header: F.phone,
          cell: (r) =>
            r.phone ? (
              <a href={`tel:${intlPhone(r.phone)}`} className="font-mono text-xs hover:text-accent" dir="ltr">
                {formatPhone(r.phone)}
              </a>
            ) : (
              "—"
            ),
          hideOnMobile: true,
        },
      ]}
      fields={[
        { name: "name", label: F.fullName, type: "text", required: true },
        { name: "title", label: F.roleTitle, type: "text", required: true },
        { name: "phone", label: F.phoneInternal, type: "tel", hint: F.phoneInternalHint },
        { name: "departmentId", label: F.department, type: "select", options: opts(departments) },
        { name: "sortOrder", label: F.sortOrder, type: "number", min: 0, max: 999, hint: F.sortOrderHint },
      ]}
      toForm={(r) => ({ name: r?.name ?? "", title: r?.title ?? "", phone: r?.phone ? formatPhone(r.phone) : "", departmentId: r?.departmentId ?? "", sortOrder: String(r?.sortOrder ?? 99) })}
      fromForm={(v, id) => ({ id, name: v.name as string, title: v.title as string, phone: normalizePhone(v.phone) ?? "", departmentId: v.departmentId as string, sortOrder: Number(v.sortOrder) || 0 })}
    />
  );
}
