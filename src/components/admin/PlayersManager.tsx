"use client";

import { useState } from "react";
import { AccessLinkButton, AccessLinkDialog, type AccessLinkState } from "@/components/admin/AccessLink";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { ResourceManager } from "@/components/dashboard/ResourceManager";
import { StatusPill } from "@/components/dashboard/DataTable";
import type { FormValues } from "@/components/dashboard/EntityForm";
import { cn } from "@/lib/cn";
import { useDict } from "@/i18n/client";

export type PlayerRow = {
  id: string;
  slug: string;
  name: string;
  firstName: string;
  lastName: string;
  number: number;
  position: string;
  dob: string;
  teamId: string;
  team: string;
  coachIds: string[];
  coach: string;
  parents: string;
  parentIds: string[];
  overall: number | null;
  attendance: number;
  status: string;
  joinedAt: string;
  positionLabel?: string;
  /** Sign-in account (admins only). */
  phone: string;
  account: string | null;
};

type Opt = { id: string; label: string };

export function PlayersManager({ rows, teams, coaches, parents, isAdmin }: { rows: PlayerRow[]; teams: (Opt & { ageGroup: string })[]; coaches: Opt[]; parents: Opt[]; isAdmin: boolean }) {
  const t = useDict();
  const F = t.admin.f;
  const POS = ["Goalkeeper", "Defender", "Midfielder", "Forward"] as const;
  const STATUS = ["active", "trial", "inactive"] as const;
  const posOpts = POS.map((p) => ({ value: p, label: t.enums.position[p] }));
  const statusOpts = STATUS.map((p) => ({ value: p, label: t.enums.accountStatus[p] }));
  const o = (xs: Opt[]) => xs.map((x) => ({ value: x.id, label: x.label }));
  const [link, setLink] = useState<AccessLinkState>(null);
  return (
    <>
    <ResourceManager<PlayerRow>
      entity="player"
      noun={t.admin.nouns.player}
      initial={rows}
      canWrite={isAdmin}
      canDelete={isAdmin}
      rowHref={(r) => `/admin/players/${r.slug}`}
      onSaved={(r, res) => res.inviteUrl && setLink({ name: r.name, url: res.inviteUrl })}
      extraActions={isAdmin ? (r) => (r.account && r.account !== "suspended" ? <AccessLinkButton entity="player" id={r.id} name={r.name} onLink={setLink} /> : null) : undefined}
      search={(r) => `${r.name} ${r.number} ${r.team} ${r.parents} ${r.phone}`}
      filters={[
        { key: "team", label: F.team, options: teams.map((t) => ({ value: t.id, label: t.ageGroup })), test: (r, v) => r.teamId === v },
        { key: "pos", label: F.position, options: posOpts, test: (r, v) => r.position === v },
        { key: "status", label: F.status, options: statusOpts, test: (r, v) => r.status === v },
      ]}
      columns={[
        {
          key: "name",
          header: F.player,
          primary: true,
          sort: (r) => r.lastName,
          cell: (r) => (
            <span className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center bg-maroon font-display text-lg text-snow">{r.number}</span>
              <span className="min-w-0">
                <span className="block truncate">{r.name}</span>
                <span className="block text-xs font-medium text-mute">{r.positionLabel ?? t.enums.position[r.position as (typeof POS)[number]] ?? r.position}</span>
              </span>
            </span>
          ),
        },
        { key: "team", header: F.team, sort: (r) => r.team, cell: (r) => <span className="font-mono text-xs">{r.team}</span> },
        { key: "coach", header: F.coach, cell: (r) => r.coach, hideOnMobile: true },
        { key: "parents", header: F.parents, cell: (r) => <span className="text-fg-dim">{r.parents || "—"}</span>, hideOnMobile: true },
        { key: "overall", header: F.overall, sort: (r) => r.overall ?? 0, cell: (r) => <span className="font-mono">{r.overall ?? "—"}</span> },
        {
          key: "att",
          header: F.attendance,
          sort: (r) => r.attendance,
          cell: (r) => <span className={cn("font-mono", r.attendance >= 90 ? "text-present" : r.attendance >= 75 ? "text-late" : "text-absent")}>{r.attendance}%</span>,
        },
        { key: "status", header: F.status, cell: (r) => <StatusPill status={r.status} label={t.enums.accountStatus[r.status as (typeof STATUS)[number]]} /> },
      ]}
      fields={[
        { name: "firstName", label: F.firstName, type: "text", required: true },
        { name: "lastName", label: F.lastName, type: "text", required: true },
        { name: "dob", label: F.dob, type: "date", required: true },
        { name: "number", label: F.number, type: "number", required: true, min: 1, max: 99 },
        { name: "position", label: F.position, type: "select", required: true, options: posOpts },
        { name: "teamId", label: F.team, type: "select", required: true, options: o(teams) },
        { name: "coachIds", label: F.coaches, type: "multiselect", required: true, options: o(coaches), span: 2 },
        { name: "parentIds", label: F.linkedParents, type: "multiselect", options: o(parents), span: 2, hint: F.linkedParentsHint },
        { name: "status", label: F.status, type: "select", required: true, options: statusOpts },
        ...(isAdmin ? [{ name: "phone", label: F.phoneLogin, type: "tel" as const, hint: F.phoneLoginHint }] : []),
      ]}
      toForm={(r) =>
        ({
          firstName: r?.firstName ?? "",
          lastName: r?.lastName ?? "",
          dob: r?.dob ?? "",
          number: r ? String(r.number) : "",
          position: r?.position ?? "",
          teamId: r?.teamId ?? "",
          coachIds: r?.coachIds ?? [],
          parentIds: r?.parentIds ?? [],
          status: r?.status ?? "active",
          phone: r?.phone ? formatPhone(r.phone) : "",
        }) satisfies FormValues
      }
      fromForm={(v, id, prev) => {
        const team = teams.find((t) => t.id === v.teamId);
        const firstName = v.firstName as string;
        const lastName = v.lastName as string;
        return {
          id,
          slug: prev?.slug ?? `${firstName}-${lastName}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          name: `${firstName} ${lastName}`,
          firstName,
          lastName,
          number: Number(v.number),
          position: v.position as string,
          dob: v.dob as string,
          teamId: v.teamId as string,
          team: team?.ageGroup ?? "—",
          coachIds: v.coachIds as string[],
          coach: coaches.find((c) => c.id === (v.coachIds as string[])[0])?.label ?? "—",
          parentIds: v.parentIds as string[],
          parents: parents.filter((p) => (v.parentIds as string[]).includes(p.id)).map((p) => p.label).join(", "),
          overall: prev?.overall ?? null,
          attendance: prev?.attendance ?? 0,
          status: v.status as string,
          joinedAt: prev?.joinedAt ?? new Date().toISOString().slice(0, 10),
          phone: normalizePhone(v.phone) ?? prev?.phone ?? "",
          account: prev?.account ?? (v.phone ? "invited" : null),
        };
      }}
    />
    <AccessLinkDialog link={link} onClose={() => setLink(null)} />
    </>
  );
}
