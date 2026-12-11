"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addAdmin, changeAdminRole, removeAdmin } from "@/app/admin/actions";
import { btn, control } from "@/components/admin/styles";
import { WsSelect } from "@/components/admin/ws-select";
import type { AdminRole } from "@/lib/admin/auth";
import type { TeamMember } from "@/lib/admin/data";

/**
 * Team access: who can sign in to the admin and what they see. Full-access admins add people by
 * email; there are no passwords, so adding someone is all it takes. Owners set in the site settings
 * are listed but cannot be changed here, so nobody can lock the owners out.
 */

type Role = { id: AdminRole; label: string; hint: string };

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(iso));

export function Team({ me, members, roles }: { me: string; members: TeamMember[]; roles: Role[] }) {
  const [rows, setRows] = useState(members);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("super_admin");
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const labelFor = (id: AdminRole) => roles.find((r) => r.id === id)?.label ?? id;

  const fail = { ok: false as const, error: "No connection. Try again." };

  function add(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await addAdmin(email, role).catch(() => fail);
      if (!r.ok) return setNotice({ text: r.error, bad: true });
      setRows((cur) => [...cur, { email: r.email, role: r.role, added_by: r.added_by, created_at: r.created_at, fixed: false }]);
      setEmail("");
      setNotice({ text: r.message ?? "Added." });
    });
  }

  function change(m: TeamMember, next: AdminRole) {
    const before = m.role;
    setRows((cur) => cur.map((x) => (x.email === m.email ? { ...x, role: next } : x)));
    start(async () => {
      const r = await changeAdminRole(m.email, next).catch(() => fail);
      if (!r.ok) {
        setRows((cur) => cur.map((x) => (x.email === m.email ? { ...x, role: before } : x)));
        return setNotice({ text: r.error, bad: true });
      }
      setNotice({ text: r.message ?? "Saved." });
    });
  }

  function remove(m: TeamMember) {
    start(async () => {
      const r = await removeAdmin(m.email).catch(() => fail);
      setConfirming(null);
      if (!r.ok) return setNotice({ text: r.error, bad: true });
      setRows((cur) => cur.filter((x) => x.email !== m.email));
      setNotice({ text: r.message ?? "Removed." });
    });
  }

  return (
    <div className="min-h-dvh bg-ws-bg text-ws-text">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 pb-[calc(2rem+env(safe-area-inset-bottom))] md:px-8 md:py-10">
        <Link href="/admin" className="text-sm text-ws-accent">‹ Admin</Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">Team access</h1>
        <p className="mt-2 max-w-prose text-sm text-ws-muted">
          Add a teammate&apos;s email and they can sign in with a link sent to that inbox. There are no passwords to share.
          Remove them and they are signed out at once.
        </p>

        <form onSubmit={add} className="mt-6 rounded-xl border border-ws-line bg-ws-panel p-4 md:p-5">
          <h2 className="text-[15px] font-semibold">Add someone</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
            <div>
              <label htmlFor="team-email" className="text-xs text-ws-muted">Email</label>
              <input id="team-email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mikaelsoninitiative.org" className={`${control} mt-1`} />
            </div>
            <div>
              <label htmlFor="team-role" className="text-xs text-ws-muted">Can see</label>
              <WsSelect id="team-role" wrapClassName="mt-1 w-full" value={role} onChange={(e) => setRole(e.target.value as AdminRole)}>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </WsSelect>
            </div>
            <button type="submit" disabled={pending || !email.trim()} className={btn("primary", "w-full sm:w-auto")}>Add</button>
          </div>
          <p className="mt-3 text-xs text-ws-muted">{roles.find((r) => r.id === role)?.hint}. We email them to say they have been added.</p>
        </form>

        {notice && (
          <p role="status" className={`mt-4 rounded-lg px-4 py-2.5 text-sm ${notice.bad ? "bg-ws-danger-bg text-ws-danger" : "bg-ws-success-bg text-ws-success"}`}>{notice.text}</p>
        )}

        <h2 className="mt-8 text-[15px] font-semibold">People with access <span className="font-normal text-ws-muted tabular-nums">{rows.length}</span></h2>
        <ul className="mt-3 divide-y divide-ws-line overflow-hidden rounded-xl border border-ws-line bg-ws-panel">
          {rows.map((m) => (
            <li key={m.email} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium">
                  {m.email}
                  {m.email === me && <span className="ml-2 text-xs font-normal text-ws-muted">You</span>}
                </p>
                <p className="mt-0.5 text-xs text-ws-muted">
                  {m.fixed ? (m.role === "super_admin" ? "Owner, set in the site settings" : "Set in the site settings") : `Added by ${m.added_by || "an admin"}${m.created_at ? ` on ${fmt(m.created_at)}` : ""}`}
                </p>
              </div>
              {m.fixed || m.email === me ? (
                <span className="text-sm text-ws-muted sm:w-44 sm:text-right">{labelFor(m.role)}</span>
              ) : confirming === m.email ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-ws-muted">Remove access?</span>
                  <button onClick={() => remove(m)} disabled={pending} className={btn("danger")}>Remove</button>
                  <button onClick={() => setConfirming(null)} className={btn("ghost")}>Keep</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <label htmlFor={`role-${m.email}`} className="sr-only">Access for {m.email}</label>
                  <WsSelect id={`role-${m.email}`} wrapClassName="w-full sm:w-44" value={m.role} disabled={pending} onChange={(e) => change(m, e.target.value as AdminRole)}>
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </WsSelect>
                  <button onClick={() => setConfirming(m.email)} className={btn("ghost", "text-ws-danger")}>Remove</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
