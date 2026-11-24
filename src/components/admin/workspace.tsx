"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { changeTicket, decidePaper, decideVolunteer, resendUploadLink, signOut } from "@/app/admin/actions";
import { ActivityIcon, CheckIcon, DownloadIcon, HandIcon, LogOutIcon, MailIcon, PaperIcon, SearchIcon, TicketIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import type { Workspace as Data } from "@/lib/admin/data";
import { SUBMISSION_STATUSES, TICKET_FILTERS, TICKET_STATUSES, VOLUNTEER_STATUSES } from "@/lib/admin/statuses";
import { CAPACITIES, FORMATS, TICKETS, TRACKS } from "@/lib/content";
import { roleName } from "@/lib/volunteers";

/**
 * The admin as one inbox: a rail of sections, a list, and a reading pane. Everything is loaded once,
 * so picking, searching and filtering are instant. Actions save in the background and update the
 * record in place; the data refreshes quietly when the window regains focus.
 */

type Paper = Data["papers"][number];
type Ticket = Data["tickets"][number];
type Volunteer = Data["volunteers"][number];
type Section = "papers" | "tickets" | "volunteers" | "interest" | "activity";

const SECTIONS: { id: Section; label: string; icon: typeof PaperIcon }[] = [
  { id: "papers", label: "Papers", icon: PaperIcon },
  { id: "tickets", label: "Tickets", icon: TicketIcon },
  { id: "volunteers", label: "Volunteers", icon: HandIcon },
  { id: "interest", label: "Interest list", icon: MailIcon },
  { id: "activity", label: "Activity", icon: ActivityIcon },
];

const DOTS: Record<string, string> = {
  received: "#a1a1aa", under_review: "#2e90fa", accepted: "#12b76a", declined: "#f04438",
  reserved: "#a1a1aa", pending: "#f79009", paid: "#12b76a", cancelled: "#f04438",
};

const TZ = "Africa/Lagos";
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ });
const fmt = (d: string | null) => (d ? longDate.format(new Date(d)) : "");
function ago(d: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000));
  if (mins < 60) return `${mins || 1}m`;
  if (mins < 1440) return `${Math.round(mins / 60)}h`;
  if (mins < 60 * 24 * 30) return `${Math.round(mins / 1440)}d`;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: TZ }).format(new Date(d));
}
const fileSize = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const money = (amount: number | null, currency: string) =>
  amount === null ? "No price yet" : new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
const label = (list: readonly { id: string; label?: string; title?: string }[], id: string) => {
  const item = list.find((x) => x.id === id);
  return item?.title ?? item?.label ?? id;
};
const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

function Dot({ status }: { status: string }) {
  return <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: DOTS[status] ?? "#a1a1aa" }} aria-hidden="true" />;
}

function Props({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-y-2.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-3">
          <dt className="text-ws-muted">{k}</dt>
          <dd className="min-w-0 break-words text-ws-text">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} className="text-ws-accent hover:underline hover:underline-offset-2">{children}</a>
);

// ── List rows, one shape per section ──

type Row = { id: string; top: string; title: string; status?: string; statusText?: string; when: string; tag?: string; search: string };

function rowsFor(section: Section, d: Data): Row[] {
  switch (section) {
    case "papers":
      return d.papers.map((p) => ({
        id: p.reference, top: p.name, title: p.title, status: p.status, statusText: label(SUBMISSION_STATUSES, p.status), when: p.created_at,
        tag: p.paper_pathname ? "PDF" : undefined, search: `${p.reference} ${p.name} ${p.email} ${p.title} ${p.organisation}`,
      }));
    case "tickets":
      return d.tickets.map((t) => ({
        id: t.reference, top: t.reference, title: `${t.name}${t.quantity > 1 ? ` × ${t.quantity}` : ""}`, status: t.status,
        statusText: t.checked_in_at ? "Checked in" : label(TICKET_STATUSES, t.status), when: t.created_at, search: `${t.reference} ${t.name} ${t.email}`,
      }));
    case "volunteers":
      return d.volunteers.map((v) => ({
        id: v.reference, top: `${roleName(v.role, v.custom_role)}, ${v.location}`, title: v.name, status: v.status, statusText: label(VOLUNTEER_STATUSES, v.status),
        when: v.created_at, tag: v.cv_pathname ? "CV" : undefined, search: `${v.reference} ${v.name} ${v.email} ${v.location}`,
      }));
    case "interest":
      return d.interest.map((i) => ({ id: i.email, top: "Interest list", title: i.email, when: i.created_at, search: i.email }));
    case "activity":
      return d.activity.map((l, n) => ({ id: String(n), top: l.email, title: `${l.action}${l.reference ? ` ${l.reference}` : ""}`, when: l.at, search: `${l.email} ${l.action} ${l.reference}` }));
  }
}

const FILTERS: Partial<Record<Section, readonly { id: string; label: string }[]>> = {
  papers: SUBMISSION_STATUSES, tickets: TICKET_FILTERS, volunteers: VOLUNTEER_STATUSES,
};

export function Workspace({ data, email, uploadsOn, initial }: { data: Data; email: string; uploadsOn: boolean; initial: { s?: string; id?: string } }) {
  const router = useRouter();
  const [d, setD] = useState(data);
  const [section, setSection] = useState<Section>(SECTIONS.some((s) => s.id === initial.s) ? (initial.s as Section) : "papers");
  const [selected, setSelected] = useState<Record<string, string | undefined>>({ [initial.s ?? "papers"]: initial.id });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [mobileDetail, setMobileDetail] = useState(Boolean(initial.id));
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // Fresh data from the server replaces the local copy.
  const [loaded, setLoaded] = useState(data);
  if (loaded !== data) {
    setLoaded(data);
    setD(data);
  }

  const refresh = useCallback(() => startRefresh(() => router.refresh()), [router]);
  useEffect(() => {
    let last = Date.now();
    const onFocus = () => {
      if (Date.now() - last > 20_000) {
        last = Date.now();
        refresh();
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const say = (text: string, bad = false) => {
    setToast({ text, bad });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 4000);
  };

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rowsFor(section, d).filter((r) => {
      if (term && !r.search.toLowerCase().includes(term)) return false;
      if (!filter) return true;
      if (filter === "checked-in") return r.statusText === "Checked in";
      return r.status === filter;
    });
  }, [d, section, q, filter]);

  const currentId = selected[section] && rows.some((r) => r.id === selected[section]) ? selected[section] : rows[0]?.id;

  // Keep the address in step, so a record can be bookmarked or shared with another admin.
  useEffect(() => {
    const params = new URLSearchParams({ s: section });
    if (currentId && section !== "activity" && section !== "interest") params.set("id", currentId);
    window.history.replaceState(null, "", `/admin?${params}`);
  }, [section, currentId]);

  const pick = (id: string) => {
    setSelected((s) => ({ ...s, [section]: id }));
    setMobileDetail(true);
  };
  const go = (s: Section) => {
    setSection(s);
    setQ("");
    setFilter("");
    setMobileDetail(false);
  };

  // j / k or arrows move through the list, / searches, Escape goes back on a phone.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        search.current?.focus();
        return;
      }
      if (e.key === "Escape") {
        if (typing) (e.target as HTMLElement).blur();
        else setMobileDetail(false);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey) return;
      const i = rows.findIndex((r) => r.id === currentId);
      const next = e.key === "j" || e.key === "ArrowDown" ? rows[i + 1] : e.key === "k" || e.key === "ArrowUp" ? rows[i - 1] : undefined;
      if (next) {
        e.preventDefault();
        setSelected((s) => ({ ...s, [section]: next.id }));
        list.current?.querySelector(`[data-id="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: "nearest" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, currentId, section]);

  // Apply a change locally at once; put it back if the server refuses.
  type Fields = Record<string, unknown>;
  type Outcome = { ok: boolean; error?: string; message?: string } & Fields;
  async function update(kind: "papers" | "tickets" | "volunteers", id: string, patch: Fields, run: () => Promise<Outcome>) {
    const rowsOf = (data: Data) => data[kind] as unknown as Fields[];
    const before = rowsOf(d).find((r) => r.reference === id);
    const apply = (p: Fields) => setD((cur) => ({ ...cur, [kind]: rowsOf(cur).map((r) => (r.reference === id ? { ...r, ...p } : r)) }) as Data);
    apply(patch);
    try {
      const { ok, error, message, ...fields } = await run();
      if (!ok) {
        if (before) apply(before);
        say(error ?? "That did not save. Try again.", true);
        return;
      }
      apply(fields);
      if (message) say(message);
    } catch {
      if (before) apply(before);
      say("That did not save. Check your connection and try again.", true);
    }
  }

  const counts: Record<Section, number> = {
    papers: d.papers.length, tickets: d.tickets.filter((t) => t.status !== "cancelled").length,
    volunteers: d.volunteers.length, interest: d.interest.length, activity: 0,
  };
  const waiting = d.papers.filter((p) => p.status === "received" || p.status === "under_review").length;
  const current = SECTIONS.find((s) => s.id === section)!;
  const wide = section === "activity" || section === "interest";

  return (
    <div className="flex h-dvh flex-col bg-ws-bg text-ws-text md:flex-row">
      {/* Rail: down the side on a computer, along the bottom on a phone. */}
      <nav aria-label="Admin" className="order-last flex shrink-0 justify-around border-t border-ws-line bg-ws-bg pb-[env(safe-area-inset-bottom)] md:order-first md:w-[4.5rem] md:flex-col md:justify-start md:gap-1 md:border-t-0 md:border-r md:px-2 md:py-3">
        <span className="mb-3 hidden size-10 place-items-center self-center rounded-lg bg-ws-accent text-xs font-semibold text-white md:grid" aria-hidden="true">RC</span>
        {SECTIONS.map(({ id, label: name, icon: Icon }) => {
          const active = id === section;
          return (
            <button
              key={id} onClick={() => go(id)} aria-current={active ? "page" : undefined} title={name}
              className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium transition-colors duration-100 md:min-h-12 md:flex-none ${
                active ? "text-ws-accent md:bg-ws-panel md:shadow-[0_0_0_1px_var(--color-ws-line),0_1px_2px_rgb(0_0_0/0.04)]" : "text-ws-muted hover:text-ws-text md:hover:bg-ws-subtle"
              }`}
            >
              <Icon className="size-5" />
              <span className="md:sr-only">{name.split(" ")[0]}</span>
              {counts[id] > 0 && (
                <span className="absolute top-1 right-[calc(50%-1.4rem)] min-w-4 rounded-full bg-ws-accent px-1 text-center text-[9px] leading-4 font-semibold text-white tabular-nums">{counts[id]}</span>
              )}
            </button>
          );
        })}
        <Link href="/admin/door" title="Door check-in" className="hidden min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-ws-muted hover:bg-ws-subtle hover:text-ws-text md:mt-auto md:flex">
          <CheckIcon className="size-5" /><span>Door</span>
        </Link>
        <form action={signOut} className="hidden md:block">
          <button title={`Sign out ${email}`} className="flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-ws-muted hover:bg-ws-subtle hover:text-ws-text">
            <LogOutIcon className="size-5" /><span>Sign out</span>
          </button>
        </form>
      </nav>

      {/* List */}
      <section className={`min-h-0 flex-1 flex-col border-ws-line bg-ws-panel md:flex md:flex-none md:border-r ${wide ? "md:flex-1" : "md:w-[23rem] lg:w-[26rem]"} ${mobileDetail && !wide ? "hidden" : "flex"}`}>
        <header className="border-b border-ws-line px-4 pt-3 pb-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[15px] font-semibold">
              {current.label} <span className="font-normal text-ws-muted tabular-nums">{rows.length}</span>
            </h1>
            <div className="flex items-center gap-1">
              {section === "tickets" && <Link href="/admin/door" className={btn("ghost", "h-8 px-2 text-xs md:hidden")}>Door</Link>}
              <button onClick={refresh} className={btn("ghost", "h-8 px-2 text-xs")} disabled={refreshing}>{refreshing ? "Refreshing…" : "Refresh"}</button>
              {section !== "activity" && (
                <a href={`/admin/export/${section === "interest" ? "interest" : section}`} className={btn("ghost", "h-8 px-2 text-xs")} title="Export CSV" download>
                  <DownloadIcon /> <span className="sr-only sm:not-sr-only">CSV</span>
                </a>
              )}
              <form action={signOut} className="md:hidden"><button className={btn("ghost", "h-8 px-2 text-xs")}>Sign out</button></form>
            </div>
          </div>
          {section === "papers" && <p className="mt-0.5 text-xs text-ws-muted">{waiting} waiting for a decision</p>}
          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ws-muted" />
              <label htmlFor="ws-search" className="sr-only">Search {current.label.toLowerCase()}</label>
              <input ref={search} id="ws-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search   /"
                className="h-9 w-full rounded-md border border-ws-line bg-ws-bg pr-2 pl-8 text-[15px] outline-none focus:border-ws-accent focus:bg-ws-panel sm:text-sm" />
            </div>
            {FILTERS[section] && (
              <>
                <label htmlFor="ws-filter" className="sr-only">Status</label>
                <select id="ws-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-md border border-ws-line bg-ws-bg px-2 text-[15px] outline-none focus:border-ws-accent sm:text-sm">
                  <option value="">All</option>
                  {FILTERS[section]!.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </>
            )}
          </div>
        </header>

        <ul ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {rows.map((r) => {
            const active = !wide && r.id === currentId;
            const inner = (
              <>
                <span className="flex items-center justify-between gap-2 text-xs text-ws-muted">
                  <span className="truncate">{r.top}</span>
                  <span className="shrink-0 tabular-nums">{ago(r.when)}</span>
                </span>
                <span className="mt-0.5 line-clamp-2 block text-sm font-medium break-words">{r.title}</span>
                {(r.statusText || r.tag) && (
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-ws-muted">
                    {r.status && <Dot status={r.statusText === "Checked in" ? "paid" : r.status} />}
                    {r.statusText}
                    {r.tag && <span className="ml-1 rounded border border-ws-line px-1 text-[10px] font-medium text-ws-text">{r.tag}</span>}
                  </span>
                )}
              </>
            );
            return (
              <li key={r.id} data-id={r.id} className="border-b border-ws-line/70">
                {wide ? (
                  section === "interest"
                    ? <a href={`mailto:${r.id}`} className="block px-4 py-3 hover:bg-ws-subtle/70">{inner}</a>
                    : <div className="px-4 py-3">{inner}</div>
                ) : (
                  <button onClick={() => pick(r.id)} aria-current={active ? "true" : undefined}
                    className={`block w-full border-l-2 px-4 py-3 text-left transition-colors duration-75 ${active ? "border-ws-accent bg-[#eef5f5]" : "border-transparent hover:bg-ws-subtle/70"}`}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
          {!rows.length && <li className="px-4 py-12 text-center text-sm text-ws-muted">{q || filter ? "Nothing matches." : "Nothing here yet."}</li>}
        </ul>
        <p className="hidden border-t border-ws-line px-4 py-2 text-[11px] text-ws-muted md:block">↑ ↓ or j k to move, / to search</p>
      </section>

      {/* Reading pane */}
      {!wide && (
        <main className={`min-h-0 min-w-0 flex-1 flex-col bg-ws-panel md:flex ${mobileDetail ? "flex" : "hidden"}`}>
          {section === "papers" && <PaperPane key={currentId} p={d.papers.find((x) => x.reference === currentId)} uploadsOn={uploadsOn} back={() => setMobileDetail(false)}
            decide={(id, status) => update("papers", id, { status }, () => decidePaper(id, status))} say={say} />}
          {section === "tickets" && <TicketPane key={currentId} t={d.tickets.find((x) => x.reference === currentId)} back={() => setMobileDetail(false)}
            change={(id, c, patch) => update("tickets", id, patch, () => changeTicket(id, c))} />}
          {section === "volunteers" && <VolunteerPane key={currentId} v={d.volunteers.find((x) => x.reference === currentId)} back={() => setMobileDetail(false)}
            decide={(id, status) => update("volunteers", id, { status }, () => decideVolunteer(id, status))} />}
        </main>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-20 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6 ${toast.bad ? "bg-[#b42318]" : "bg-ws-text"}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

// ── Reading panes ──

function PaneBar({ back, children, id }: { back: () => void; children?: ReactNode; id: string }) {
  return (
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-ws-line px-4 py-2 md:px-6">
      <div className="flex items-center gap-2">
        <button onClick={back} className={btn("ghost", "h-8 px-2 md:hidden")} aria-label="Back to the list">‹ Back</button>
        <span className="text-xs text-ws-muted tabular-nums">{id}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}

const VERB: Record<string, string> = { accepted: "accept", declined: "decline", under_review: "mark under review", received: "mark received" };

const Empty = () => <div className="grid flex-1 place-items-center text-sm text-ws-muted">Pick something from the list.</div>;

function Decision({ statuses, value, onPick, confirmFor }: { statuses: readonly { id: string; label: string }[]; value: string; onPick: (s: string) => void; confirmFor?: (s: string) => string | null }) {
  const [asking, setAsking] = useState<string | null>(null);
  if (asking) {
    return (
      <span className="flex flex-wrap items-center gap-2 rounded-md bg-[#fffaeb] px-2 py-1 text-sm">
        <span className="text-[#93370d]">{confirmFor?.(asking)}</span>
        <button className={btn("primary", "h-8")} onClick={() => { onPick(asking); setAsking(null); }}>Yes, {VERB[asking] ?? label(statuses, asking).toLowerCase()}</button>
        <button className={btn("ghost", "h-8")} onClick={() => setAsking(null)}>Cancel</button>
      </span>
    );
  }
  return (
    <span role="radiogroup" aria-label="Decision" className="flex flex-wrap rounded-md border border-ws-line p-0.5">
      {statuses.map((s) => (
        <button key={s.id} role="radio" aria-checked={value === s.id}
          onClick={() => { if (s.id === value) return; const ask = confirmFor?.(s.id); if (ask) setAsking(s.id); else onPick(s.id); }}
          className={`flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors duration-75 ${value === s.id ? "bg-ws-text text-white" : "text-ws-muted hover:bg-ws-subtle hover:text-ws-text"}`}>
          <Dot status={s.id} /> {s.label}
        </button>
      ))}
    </span>
  );
}

function PaperPane({ p, uploadsOn, back, decide, say }: { p?: Paper; uploadsOn: boolean; back: () => void; decide: (id: string, s: string) => void; say: (t: string, bad?: boolean) => void }) {
  const [sending, setSending] = useState(false);
  if (!p) return <Empty />;
  const mailto = `mailto:${p.email}?subject=${encodeURIComponent(`Your abstract ${p.reference}`)}`;
  const first = p.name.split(" ")[0];
  return (
    <>
      <PaneBar back={back} id={p.reference}>
        <Decision statuses={SUBMISSION_STATUSES} value={p.status} onPick={(s) => decide(p.reference, s)}
          confirmFor={(s) => (s === "accepted" ? `Accept and email ${first}${uploadsOn ? " an upload link" : ""}?` : s === "declined" ? `Decline and email ${first}?` : null)} />
        <a href={mailto} className={btn("secondary", "h-8")}><MailIcon /> Email</a>
      </PaneBar>
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-ws-muted"><Dot status={p.status} /> {label(SUBMISSION_STATUSES, p.status)}, {label(TRACKS, p.track)}</p>
        <h2 className="mt-3 max-w-3xl text-2xl leading-snug font-semibold tracking-[-0.015em] text-pretty">{p.title}</h2>
        <p className="mt-1.5 text-sm text-ws-muted">{p.name}{p.organisation && `, ${p.organisation}`}</p>

        <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <section>
            <h3 className="flex items-baseline justify-between text-sm font-semibold">Abstract <span className="text-xs font-normal text-ws-muted tabular-nums">{words(p.abstract)} words</span></h3>
            <p className="mt-3 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">{p.abstract}</p>
          </section>
          <aside className="grid content-start gap-6">
            <Props rows={[
              ["Email", <A key="e" href={mailto}>{p.email}</A>],
              ["Submitting as", label(CAPACITIES, p.capacity)],
              ["Format", label(FORMATS, p.format)],
              ["Submitted", fmt(p.created_at)],
              ...(p.decided_at ? [["Last decision", `${fmt(p.decided_at)}, ${p.decided_by}`] as [string, string]] : []),
            ]} />
            <section className="rounded-lg border border-ws-line p-4">
              <h3 className="text-sm font-semibold">Full paper</h3>
              {p.paper_pathname && p.paper_filename ? (
                <>
                  <p className="mt-2 text-sm break-all">{p.paper_filename}</p>
                  <p className="text-xs text-ws-muted">{fileSize(p.paper_size ?? 0)}, {fmt(p.paper_uploaded_at)}</p>
                  <a href={`/admin/files/papers/${p.reference}`} className={btn("primary", "mt-3 w-full")}><DownloadIcon /> Download PDF</a>
                </>
              ) : (
                <p className="mt-2 text-sm text-ws-muted">{p.status === "accepted" ? "Not uploaded yet." : "Authors upload it after acceptance."}</p>
              )}
              {p.status === "accepted" && uploadsOn && (
                <button className={btn("secondary", "mt-2 w-full")} disabled={sending}
                  onClick={async () => {
                    setSending(true);
                    const r = await resendUploadLink(p.reference).catch(() => ({ ok: false as const, error: "That did not send. Try again." }));
                    setSending(false);
                    say(r.ok ? (r.message ?? "Sent.") : r.error, !r.ok);
                  }}>
                  <MailIcon /> {sending ? "Sending…" : "Email a new upload link"}
                </button>
              )}
            </section>
          </aside>
        </div>
      </article>
    </>
  );
}

function TicketPane({ t, back, change }: { t?: Ticket; back: () => void; change: (id: string, c: "checkIn" | "undoCheckIn" | "cancel" | "restore", patch: Partial<Ticket>) => void }) {
  if (!t) return <Empty />;
  const cancelled = t.status === "cancelled";
  const people = t.quantity === 1 ? "1 person" : `${t.quantity} people`;
  const now = new Date().toISOString();
  return (
    <>
      <PaneBar back={back} id={t.reference}>
        <a href={`mailto:${t.email}?subject=${encodeURIComponent(`Your ticket ${t.reference}`)}`} className={btn("secondary", "h-8")}><MailIcon /> Email</a>
      </PaneBar>
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        <p className="flex items-center gap-1.5 text-xs text-ws-muted"><Dot status={t.status} /> {label(TICKET_STATUSES, t.status)}{t.checked_in_at && ", checked in"}</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.015em]">{t.name}</h2>
        <p className="mt-1 text-sm text-ws-muted">{label(TICKETS, t.ticket)}, admits {people}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {cancelled ? null : t.checked_in_at ? (
            <button className={btn("secondary", "h-11 px-5")} onClick={() => change(t.reference, "undoCheckIn", { checked_in_at: null })}>Undo check-in</button>
          ) : (
            <button className={btn("primary", "h-11 px-5 text-[15px]")} onClick={() => change(t.reference, "checkIn", { checked_in_at: now })}><CheckIcon /> Check in {people}</button>
          )}
          {cancelled
            ? <button className={btn("secondary", "h-11 px-5")} onClick={() => change(t.reference, "restore", { cancelled_at: null })}>Restore ticket</button>
            : <button className={btn("danger", "h-11 px-5")} onClick={() => change(t.reference, "cancel", { status: "cancelled", cancelled_at: now, checked_in_at: null })}>Cancel ticket</button>}
        </div>
        {t.status === "pending" && !cancelled && <p className="mt-2 text-xs text-[#b54708]">Payment has not been confirmed for this order.</p>}
        {t.status === "paid" && !cancelled && <p className="mt-2 text-xs text-ws-muted">Cancelling does not refund the payment. Refund it in Paystack.</p>}

        <div className="mt-8 max-w-xl">
          <Props rows={[
            ["Email", <A key="e" href={`mailto:${t.email}`}>{t.email}</A>],
            ["Attending as", t.capacity ? label(CAPACITIES, t.capacity) : "Not given"],
            ["Amount", money(t.amount, t.currency)],
            ["Ordered", fmt(t.created_at)],
            ...(t.paid_at ? [["Paid", fmt(t.paid_at)] as [string, string]] : []),
            ...(t.checked_in_at ? [["Checked in", fmt(t.checked_in_at)] as [string, string]] : []),
            ...(t.cancelled_at ? [["Cancelled", fmt(t.cancelled_at)] as [string, string]] : []),
          ]} />
        </div>
      </article>
    </>
  );
}

function VolunteerPane({ v, back, decide }: { v?: Volunteer; back: () => void; decide: (id: string, s: string) => void }) {
  if (!v) return <Empty />;
  const mailto = `mailto:${v.email}?subject=${encodeURIComponent(`Volunteering at the conference (${v.reference})`)}`;
  const linkedin = v.linkedin ? (/^https?:\/\//i.test(v.linkedin) ? v.linkedin : `https://${v.linkedin}`) : "";
  return (
    <>
      <PaneBar back={back} id={v.reference}>
        <Decision statuses={VOLUNTEER_STATUSES} value={v.status} onPick={(s) => decide(v.reference, s)} />
        <a href={mailto} className={btn("secondary", "h-8")}><MailIcon /> Email</a>
      </PaneBar>
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        <p className="flex items-center gap-1.5 text-xs text-ws-muted"><Dot status={v.status} /> {label(VOLUNTEER_STATUSES, v.status)}. Decisions here are not emailed.</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.015em]">{v.name}</h2>
        <p className="mt-1 text-sm text-ws-muted">{roleName(v.role, v.custom_role)}, {v.location}</p>

        <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid content-start gap-8">
            <section><h3 className="text-sm font-semibold">Experience</h3><p className="mt-2 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">{v.experience}</p></section>
            <section><h3 className="text-sm font-semibold">Why they want to help</h3><p className="mt-2 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">{v.motivation}</p></section>
          </div>
          <aside className="grid content-start gap-6">
            <Props rows={[
              ["Email", <A key="e" href={mailto}>{v.email}</A>],
              ["Phone", <A key="p" href={`tel:${v.phone.replace(/[^\d+]/g, "")}`}>{v.phone}</A>],
              ["Availability", v.availability],
              ["Hours a week", String(v.hours_per_week)],
              ["Volunteered before", v.volunteered_before ? "Yes" : "No"],
              ["LinkedIn", linkedin ? <a key="l" href={linkedin} target="_blank" rel="noopener noreferrer" className="break-all text-ws-accent hover:underline">{v.linkedin}</a> : "Not given"],
              ["Applied", fmt(v.created_at)],
            ]} />
            {v.cv_pathname && (
              <section className="rounded-lg border border-ws-line p-4">
                <h3 className="text-sm font-semibold">CV</h3>
                <p className="mt-2 text-sm break-all">{v.cv_filename}</p>
                <p className="text-xs text-ws-muted">{fileSize(v.cv_size ?? 0)}</p>
                <a href={`/admin/files/volunteers/${v.reference}`} className={btn("primary", "mt-3 w-full")}><DownloadIcon /> Download CV</a>
              </section>
            )}
          </aside>
        </div>
      </article>
    </>
  );
}
