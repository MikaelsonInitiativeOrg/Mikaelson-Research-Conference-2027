"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { changeTicket } from "@/app/admin/actions";
import type { loadDoor } from "@/lib/admin/data";
import { TICKET_STATUSES, statusLabel } from "@/lib/admin/statuses";

/**
 * The door: a phone screen for the entrance. Search a name or reference and check people in with
 * one tap. The tap shows at once; if it does not save, the card goes back and says so.
 */

type Ticket = Awaited<ReturnType<typeof loadDoor>>[number];

export function Door({ tickets }: { tickets: Ticket[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(tickets);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const [loaded, setLoaded] = useState(tickets);
  if (loaded !== tickets) {
    setLoaded(tickets);
    setRows(tickets);
  }

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((t) => t.status !== "cancelled" && (!term || `${t.name} ${t.reference} ${t.email}`.toLowerCase().includes(term)));
  }, [rows, q]);
  const inside = rows.filter((t) => t.checked_in_at).reduce((n, t) => n + t.quantity, 0);
  const expected = rows.filter((t) => t.status !== "cancelled").reduce((n, t) => n + t.quantity, 0);

  async function toggle(t: Ticket) {
    const checkingIn = !t.checked_in_at;
    const set = (checked_in_at: string | null) => setRows((cur) => cur.map((r) => (r.reference === t.reference ? { ...r, checked_in_at } : r)));
    set(checkingIn ? new Date().toISOString() : null);
    setError("");
    const result = await changeTicket(t.reference, checkingIn ? "checkIn" : "undoCheckIn").catch(() => ({ ok: false as const, error: "No connection. Try again." }));
    if (!result.ok) {
      set(t.checked_in_at);
      setError(`${t.name}: ${result.error}`);
    }
  }

  return (
    <div className="min-h-dvh bg-ws-bg">
      <div className="mx-auto flex min-h-dvh max-w-[30rem] flex-col bg-ws-bg">
        <header className="sticky top-0 z-10 border-b border-ws-line bg-ws-panel px-5 pt-5 pb-4 text-ws-text">
          <div className="flex items-center justify-between text-sm">
            <Link href="/admin?s=tickets" className="text-ws-accent">‹ Admin</Link>
            <button onClick={() => startRefresh(() => router.refresh())} className="text-ws-muted">{refreshing ? "Refreshing…" : "Refresh"}</button>
          </div>
          <h1 className="mt-2 text-[1.75rem] leading-tight font-semibold">Door</h1>
          <p className="text-sm text-ws-muted tabular-nums">{inside} of {expected} people checked in</p>
          <label htmlFor="door-search" className="sr-only">Search name or reference</label>
          <input id="door-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or reference" autoComplete="off"
            className="mt-4 h-12 w-full rounded-xl bg-ws-subtle px-4 text-base text-ws-text outline-none placeholder:text-ws-muted focus:bg-ws-line focus:ring-2 focus:ring-ws-accent/40" />
        </header>

        {error && <p role="alert" className="mx-4 mt-4 rounded-xl bg-ws-danger-bg px-4 py-3 text-sm text-ws-danger">{error}</p>}

        <ul className="flex-1 space-y-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {shown.map((t) => {
            const done = Boolean(t.checked_in_at);
            return (
              <li key={t.reference} className="flex items-center gap-3 rounded-2xl bg-ws-panel p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-semibold text-ws-text">{t.name}</p>
                  <p className="text-sm text-ws-muted">Admits {t.quantity}, {statusLabel(TICKET_STATUSES, t.status).toLowerCase()}</p>
                  <p className="font-mono text-xs text-ws-muted">{t.reference}</p>
                  {t.status === "pending" && <p className="mt-1 text-xs font-medium text-ws-warn">Payment not confirmed</p>}
                </div>
                <button onClick={() => toggle(t)} aria-pressed={done}
                  className={`h-14 w-32 shrink-0 rounded-xl text-base font-semibold transition-[background-color,transform] duration-150 active:scale-[0.97] ${done ? "bg-ws-success-bg text-ws-success" : "bg-[#ffe665] text-[#003e45]"}`}>
                  {done ? "✓ Inside" : "Check in"}
                </button>
              </li>
            );
          })}
          {!shown.length && <li className="px-2 py-12 text-center text-ws-muted">{q ? `No ticket matches “${q}”.` : "No tickets yet."}</li>}
        </ul>
      </div>
    </div>
  );
}
