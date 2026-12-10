"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import {
  assignTrack, changeTicket, decidePaper, decideVolunteer, markRevisionReceived, recommendPaper, removeReview, requestRevision,
  resendUploadLink, saveReview, screenPaper, sendWorkflowMessage, signOut, type ReviewInput,
} from "@/app/admin/actions";
import { ActivityIcon, CheckIcon, DownloadIcon, HandIcon, HomeIcon, LogOutIcon, MailIcon, PaperIcon, ReviewIcon, SearchIcon, TicketIcon } from "@/components/admin/icons";
import { Overview, stageOf, type Scope } from "@/components/admin/overview";
import { PositionsPane, RecruitmentApplicationPane } from "@/components/admin/recruitment-panes";
import { btn, control } from "@/components/admin/styles";
import type { Workspace as Data } from "@/lib/admin/data";
import { isDiscontinuedPosition } from "@/lib/recruitment/positions";
import {
  DECISIONS, MESSAGE_KINDS, RECOMMENDATIONS, RECRUITMENT_STATUSES, REVIEW_SLOTS, REVIEW_STATUSES, SCREENING, SUBMISSION_STATUSES, TICKET_FILTERS, TICKET_STATUSES, VOLUNTEER_STATUSES,
} from "@/lib/admin/statuses";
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
type Review = Paper["reviews"][number];
type Section = "overview" | "papers" | "reviewers" | "tickets" | "recruitment" | "positions" | "volunteers" | "interest" | "activity";

const SECTIONS: { id: Section; label: string; icon: typeof PaperIcon; superOnly?: boolean }[] = [
  { id: "overview", label: "Overview", icon: HomeIcon, superOnly: true },
  { id: "papers", label: "Papers", icon: PaperIcon, superOnly: true },
  { id: "reviewers", label: "Reviewers", icon: ReviewIcon, superOnly: true },
  { id: "tickets", label: "Tickets", icon: TicketIcon, superOnly: true },
  { id: "recruitment", label: "Recruitment", icon: HandIcon },
  { id: "positions", label: "Positions", icon: PaperIcon },
  { id: "volunteers", label: "Volunteers", icon: HandIcon },
  { id: "interest", label: "Interest list", icon: MailIcon, superOnly: true },
  { id: "activity", label: "Activity", icon: ActivityIcon },
];

const DOTS: Record<string, string> = {
  received: "#a1a1aa", under_review: "#2e90fa", revision: "#f79009", shortlisted: "#7a5af8", interview: "#f79009", accepted: "#12b76a", declined: "#f04438", rejected: "#f04438",
  conflict: "#f04438", completed: "#12b76a", ongoing: "#2e90fa",
  reserved: "#a1a1aa", pending: "#f79009", paid: "#12b76a", cancelled: "#f04438",
  open: "#12b76a", closed: "#a1a1aa",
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

type Row = { id: string; top: string; title: string; status?: string; statusText?: string; when: string; tag?: string; search: string; flags?: string[] };

// Where each paper stands in the review workflow, for the list filters and the progress line.
function flagsOf(p: Paper) {
  const f: string[] = [];
  const open = p.status !== "accepted" && p.status !== "declined";
  if (p.screening === "pending" && open) f.push("f:screen");
  if (p.screening !== "ineligible" && open && p.reviews.length < 2) f.push("f:assign");
  if (open && p.reviews.some((r) => r.status !== "completed")) f.push("f:reviewing");
  if (open && p.reviews.length === 2 && p.reviews.every((r) => r.status === "completed") && !p.recommendation) f.push("f:consolidate");
  if (open && p.recommendation) f.push("f:director");
  if (p.reviews.some((r) => r.conflict)) f.push("f:conflict");
  if (p.status === "accepted" && !p.confirmed_at) f.push("f:confirm");
  return f;
}
const WORKFLOW_FILTERS = [
  { id: "f:screen", label: "Needs screening" },
  { id: "f:assign", label: "Needs reviewers" },
  { id: "f:reviewing", label: "Reviews outstanding" },
  { id: "f:consolidate", label: "Ready for the track's recommendation" },
  { id: "f:director", label: "With the Conference Director" },
  { id: "f:conflict", label: "Conflict declared" },
  { id: "f:confirm", label: "Accepted, not yet confirmed" },
] as const;

type Assignment = Review & { paper: Paper };
type Reviewer = { key: string; name: string; email: string; items: Assignment[] };
function reviewersOf(d: Data): Reviewer[] {
  const map = new Map<string, Reviewer>();
  for (const p of d.papers) for (const r of p.reviews) {
    const key = (r.reviewer_email || r.reviewer_name).toLowerCase();
    const entry = map.get(key) ?? { key, name: r.reviewer_name, email: r.reviewer_email, items: [] };
    entry.items.push({ ...r, paper: p });
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function rowsFor(section: Section, d: Data): Row[] {
  switch (section) {
    case "overview":
      return [];
    case "papers":
      return d.papers.map((p) => ({
        id: p.reference, top: p.name, title: p.title, status: p.status, statusText: label(SUBMISSION_STATUSES, p.status), when: p.created_at,
        tag: [p.reviews.length ? `${p.reviews.filter((r) => r.status === "completed").length}/2 reviews` : "", p.paper_pathname ? "PDF" : ""].filter(Boolean).join(", ") || undefined,
        search: `${p.reference} ${p.name} ${p.email} ${p.title} ${p.organisation} ${p.country} ${p.keywords} ${p.coauthors} ${p.reviews.map((r) => r.reviewer_name).join(" ")}`, flags: flagsOf(p),
      }));
    case "reviewers":
      return reviewersOf(d).map((r) => {
        const done = r.items.filter((i) => i.status === "completed").length, conflicts = r.items.filter((i) => i.conflict).length;
        return {
          id: r.key, top: r.email || "No email recorded", title: r.name, status: conflicts ? "conflict" : done === r.items.length ? "completed" : "ongoing",
          statusText: `${r.items.length} assigned, ${done} completed`, tag: conflicts ? `${conflicts} conflict${conflicts > 1 ? "s" : ""}` : undefined,
          when: r.items.map((i) => i.updated_at).sort().at(-1)!, search: `${r.name} ${r.email} ${r.items.map((i) => i.reference).join(" ")}`,
          flags: conflicts ? ["f:conflict"] : [],
        };
      });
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
    case "recruitment":
      return d.recruitment.map((a) => {
        const roleTitle = d.positions.find((p) => p.slug === a.position_slug)?.title ?? a.position_slug;
        const discontinued = isDiscontinuedPosition(a.position_slug);
        return {
          id: a.reference,
          top: `${roleTitle}${discontinued ? " (Discontinued)" : ""}`,
          title: a.full_name,
          status: a.status,
          statusText: label(RECRUITMENT_STATUSES, a.status),
          when: a.created_at,
          tag: a.cv_url ? "CV" : undefined,
          search: `${a.reference} ${a.full_name} ${a.email} ${roleTitle} ${a.city_state}`,
        };
      });
    case "positions":
      return d.positions
        .filter((p) => !isDiscontinuedPosition(p.slug))
        .map((p) => ({
          id: p.slug,
          top: p.department,
          title: p.title,
          status: p.status,
          statusText: `${p.status === "open" ? "Open" : "Closed"}${p.published ? "" : " (Draft)"} · ${p.application_count} apps`,
          when: p.updated_at,
          search: `${p.slug} ${p.title} ${p.department}`,
        }));
    case "interest":
      return d.interest.map((i) => ({ id: i.email, top: "Interest list", title: i.email, when: i.created_at, search: i.email }));
    case "activity":
      return d.activity.map((l, n) => ({ id: String(n), top: l.email, title: `${l.action}${l.reference ? ` ${l.reference}` : ""}`, when: l.at, search: `${l.email} ${l.action} ${l.reference}` }));
  }
}

const FILTERS: Partial<Record<Section, readonly { id: string; label: string }[]>> = {
  papers: [...SUBMISSION_STATUSES, ...WORKFLOW_FILTERS],
  reviewers: [{ id: "f:conflict", label: "Conflict declared" }],
  tickets: TICKET_FILTERS,
  volunteers: VOLUNTEER_STATUSES,
  recruitment: RECRUITMENT_STATUSES,
  positions: [
    { id: "open", label: "Open" },
    { id: "closed", label: "Closed" },
  ],
};

export function Workspace({ data, email, uploadsOn, initial }: { data: Data; email: string; uploadsOn: boolean; initial: { s?: string; id?: string } }) {
  const router = useRouter();
  const [d, setD] = useState(data);
  const visibleSections = useMemo(
    () => SECTIONS.filter((s) => !s.superOnly || d.role === "super_admin"),
    [d.role],
  );
  const defaultSection = visibleSections[0]?.id ?? "recruitment";
  const [section, setSection] = useState<Section>(
    visibleSections.some((s) => s.id === initial.s) ? (initial.s as Section) : defaultSection,
  );
  const [selected, setSelected] = useState<Record<string, string | undefined>>({
    [visibleSections.some((s) => s.id === initial.s) ? (initial.s as string) : defaultSection]: initial.id,
  });
  // A slice opened from a chart on the overview: papers by country, track, category or stage, or volunteers by area.
  const [scope, setScope] = useState<Scope | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [creatingPosition, setCreatingPosition] = useState(false);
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
    const volunteerScope = section === "volunteers" && scope?.kind === "role" && scope.value
      ? new Set(d.volunteers.filter((v) => v.role === scope.value).map((v) => v.reference))
      : null;
    const inScope = volunteerScope ?? (section === "papers" && scope
      ? new Set(d.papers.filter((p) =>
          scope.kind === "country" ? p.country.trim() === scope.value
          : scope.kind === "track" ? (p.assigned_track ?? p.track) === scope.value
          : scope.kind === "category" ? p.capacity === scope.value
          : stageOf(p) === scope.value).map((p) => p.reference))
      : null);
    return rowsFor(section, d).filter((r) => {
      if (inScope && !inScope.has(r.id)) return false;
      if (term && !r.search.toLowerCase().includes(term)) return false;
      if (section === "recruitment" && roleFilter) {
        const app = d.recruitment.find((a) => a.reference === r.id);
        if (app?.position_slug !== roleFilter) return false;
      }
      if (!filter) return true;
      if (filter === "checked-in") return r.statusText === "Checked in";
      if (filter.startsWith("f:")) return r.flags?.includes(filter) ?? false;
      return r.status === filter;
    });
  }, [d, section, q, filter, roleFilter, scope]);

  const currentId = selected[section] && rows.some((r) => r.id === selected[section]) ? selected[section] : rows[0]?.id;

  // Keep the address in step, so a record can be bookmarked or shared with another admin.
  useEffect(() => {
    const params = new URLSearchParams({ s: section });
    if (currentId && section !== "activity" && section !== "interest") params.set("id", currentId);
    window.history.replaceState(null, "", `/admin?${params}`);
  }, [section, currentId]);

  const pick = (id: string) => {
    setCreatingPosition(false);
    setSelected((s) => ({ ...s, [section]: id }));
    setMobileDetail(true);
  };
  const go = (s: Section) => {
    setSection(s);
    setCreatingPosition(false);
    setQ("");
    setFilter("");
    setRoleFilter("");
    setScope(null);
    setMobileDetail(false);
  };
  const openScope = (sc: Scope | null) => {
    // Volunteers open by area as a chip, or by decision through the status filter; everything else is papers.
    if (sc?.kind === "role" || sc?.kind === "vstatus") {
      go("volunteers");
      if (sc.kind === "vstatus") setFilter(sc.value);
      else if (sc.value) setScope(sc);
      return;
    }
    go("papers");
    setScope(sc);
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
        return false;
      }
      // Leave out anything the server did not send back, so it does not blank a field.
      apply(Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)));
      if (message) say(message);
      return true;
    } catch {
      if (before) apply(before);
      say("That did not save. Check your connection and try again.", true);
      return false;
    }
  }

  const openPaper = (reference: string) => {
    setSection("papers");
    setQ("");
    setFilter("");
    setScope(null);
    setSelected((s) => ({ ...s, papers: reference }));
    setMobileDetail(true);
  };
  const reviewers = useMemo(() => reviewersOf(d), [d]);
  const progress = useMemo(() => {
    const all = d.papers.map(flagsOf);
    const n = (f: string) => all.filter((x) => x.includes(f)).length;
    return [[n("f:screen"), "to screen"], [n("f:assign"), "need reviewers"], [n("f:reviewing"), "with reviews outstanding"], [n("f:director"), "with the Director"], [d.papers.filter((p) => p.status === "revision").length, "awaiting revision"]] as [number, string][];
  }, [d]);

  const counts: Record<Section, number> = {
    overview: 0,
    papers: d.papers.length,
    reviewers: reviewers.length,
    tickets: d.tickets.filter((t) => t.status !== "cancelled").length,
    recruitment: d.recruitment.length,
    positions: d.positions.filter((p) => !isDiscontinuedPosition(p.slug) && p.status === "open").length,
    volunteers: d.volunteers.length,
    interest: d.interest.length,
    activity: 0,
  };
  const current = visibleSections.find((s) => s.id === section) ?? visibleSections[0]!;
  const wide = section === "activity" || section === "interest";

  return (
    <div className="flex h-dvh flex-col bg-ws-bg text-ws-text md:flex-row">
      {/* Rail: down the side on a computer, along the bottom on a phone. */}
      <nav aria-label="Admin" className="order-last flex shrink-0 justify-around border-t border-ws-line bg-ws-bg pb-[env(safe-area-inset-bottom)] md:order-first md:w-[4.5rem] md:flex-col md:justify-start md:gap-1 md:border-t-0 md:border-r md:px-2 md:py-3">
        <span className="mb-3 hidden size-10 place-items-center self-center rounded-lg bg-ws-accent text-xs font-semibold text-ws-on-accent md:grid" aria-hidden="true">RC</span>
        {visibleSections.map(({ id, label: name, icon: Icon }) => {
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
                <span className="absolute top-1 right-[calc(50%-1.4rem)] min-w-4 rounded-full bg-ws-accent px-1 text-center text-[9px] leading-4 font-semibold text-ws-on-accent tabular-nums">{counts[id]}</span>
              )}
            </button>
          );
        })}
        {d.role === "super_admin" && (
          <Link href="/admin/door" title="Door check-in" className="hidden min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-ws-muted hover:bg-ws-subtle hover:text-ws-text md:mt-auto md:flex">
            <CheckIcon className="size-5" /><span>Door</span>
          </Link>
        )}
        <form action={signOut} className={`hidden md:block ${d.role !== "super_admin" ? "md:mt-auto" : ""}`}>
          <button title={`Sign out ${email}`} className="flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-ws-muted hover:bg-ws-subtle hover:text-ws-text">
            <LogOutIcon className="size-5" /><span>Sign out</span>
          </button>
        </form>
      </nav>

      {section === "overview" && (
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
          <Overview d={d} open={openScope} openPaper={openPaper} go={go} />
        </main>
      )}

      {/* List */}
      {section !== "overview" && <section className={`min-h-0 flex-1 flex-col border-ws-line bg-ws-panel md:flex md:flex-none md:border-r ${wide ? "md:flex-1" : "md:w-[23rem] lg:w-[26rem]"} ${mobileDetail && !wide ? "hidden" : "flex"}`}>
        <header className="border-b border-ws-line px-4 pt-3 pb-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[15px] font-semibold">
              {current.label} <span className="font-normal text-ws-muted tabular-nums">{rows.length}</span>
            </h1>
            <div className="flex items-center gap-1">
              {section === "tickets" && <Link href="/admin/door" className={btn("ghost", "h-8 px-2 text-xs md:hidden")}>Door</Link>}
              {section === "positions" && (
                <button
                  type="button"
                  onClick={() => {
                    setCreatingPosition(true);
                    setMobileDetail(true);
                  }}
                  className={btn("primary", "h-8 px-2.5 text-xs")}
                >
                  + New
                </button>
              )}
              <button onClick={refresh} className={btn("ghost", "h-8 px-2 text-xs")} disabled={refreshing}>{refreshing ? "Refreshing…" : "Refresh"}</button>
              {section !== "activity" && section !== "positions" && (
                <a
                  href={`/admin/export/${section === "reviewers" ? "reviews" : section}${section === "recruitment" && roleFilter ? `?role=${encodeURIComponent(roleFilter)}` : ""}`}
                  className={btn("ghost", "h-8 px-2 text-xs")}
                  title="Export CSV"
                  download
                >
                  <DownloadIcon /> <span className="sr-only sm:not-sr-only">CSV</span>
                </a>
              )}
              {section === "papers" && (
                <a href="/admin/export/messages" className={btn("ghost", "h-8 px-2 text-xs")} title="Export the emails sent to contributors" download>
                  <MailIcon /> <span className="sr-only sm:not-sr-only">Emails</span>
                </a>
              )}
              <form action={signOut} className="md:hidden"><button className={btn("ghost", "h-8 px-2 text-xs")}>Sign out</button></form>
            </div>
          </div>
          {section === "papers" && (
            <p className="mt-0.5 text-xs text-ws-muted">
              {progress.filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(", ") || "Nothing waiting"}
            </p>
          )}
          {section === "reviewers" && <p className="mt-0.5 text-xs text-ws-muted">Assign reviewers from a paper. Everyone assigned is listed here.</p>}
          {(section === "papers" || section === "volunteers") && scope && (
            <p className="mt-2 flex items-center gap-2">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ws-highlight py-0.5 pr-1 pl-2.5 text-xs font-medium text-ws-on-accent">
                <span className="truncate">{scope.label}</span>
                <button onClick={() => setScope(null)} aria-label={`Show everything, not just ${scope.label}`} className="grid size-4 place-items-center rounded-full hover:bg-black/10">×</button>
              </span>
              <button onClick={() => go("overview")} className="text-xs text-ws-accent hover:underline">Back to overview</button>
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {/* Recruitment has two filters, so its search gets a row of its own. */}
            <div className={`relative min-w-0 flex-1 ${section === "recruitment" ? "basis-full" : ""}`}>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ws-muted" />
              <label htmlFor="ws-search" className="sr-only">Search {current.label.toLowerCase()}</label>
              <input ref={search} id="ws-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search   /"
                className="h-9 w-full rounded-md border border-ws-line bg-ws-bg pr-2 pl-8 text-[15px] outline-none focus:border-ws-accent focus:bg-ws-panel sm:text-sm" />
            </div>
            {section === "recruitment" && (
              <>
                <label htmlFor="ws-role-filter" className="sr-only">Role</label>
                <select
                  id="ws-role-filter"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-9 min-w-0 flex-1 rounded-md border border-ws-line bg-ws-bg px-2 text-[15px] outline-none focus:border-ws-accent sm:text-sm"
                >
                  <option value="">All roles</option>
                  {d.positions
                    .filter((p) => !isDiscontinuedPosition(p.slug))
                    .map((p) => (
                      <option key={p.slug} value={p.slug}>{p.title}</option>
                    ))}
                  {d.positions.some((p) => isDiscontinuedPosition(p.slug) && p.application_count > 0) && (
                    <optgroup label="Discontinued (Historical)">
                      {d.positions
                        .filter((p) => isDiscontinuedPosition(p.slug) && p.application_count > 0)
                        .map((p) => (
                          <option key={p.slug} value={p.slug}>{p.title} (Discontinued)</option>
                        ))}
                    </optgroup>
                  )}
                </select>
              </>
            )}
            {FILTERS[section] && (
              <>
                <label htmlFor="ws-filter" className="sr-only">Status</label>
                <select id="ws-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className={`h-9 rounded-md ${section === "recruitment" ? "min-w-0 flex-1" : "w-36 shrink-0"} border border-ws-line bg-ws-bg px-2 text-[15px] outline-none focus:border-ws-accent sm:text-sm`}>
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
                    className={`block w-full border-l-2 px-4 py-3 text-left transition-colors duration-75 ${active ? "border-ws-accent bg-ws-subtle" : "border-transparent hover:bg-ws-subtle/70"}`}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
          {!rows.length && <li className="px-4 py-12 text-center text-sm text-ws-muted">{q || filter || scope ? "Nothing matches." : "Nothing here yet."}</li>}
        </ul>
        <p className="hidden border-t border-ws-line px-4 py-2 text-[11px] text-ws-muted md:block">↑ ↓ or j k to move, / to search</p>
      </section>}

      {/* Reading pane */}
      {!wide && section !== "overview" && (
        <main className={`min-h-0 min-w-0 flex-1 flex-col bg-ws-panel md:flex ${mobileDetail ? "flex" : "hidden"}`}>
          {section === "papers" && <PaperPane key={currentId} p={d.papers.find((x) => x.reference === currentId)} uploadsOn={uploadsOn} back={() => setMobileDetail(false)}
            save={(id, patch, run) => update("papers", id, patch, run)} say={say} known={reviewers} />}
          {section === "reviewers" && <ReviewerPane key={currentId} r={reviewers.find((x) => x.key === currentId)} back={() => setMobileDetail(false)} open={openPaper} />}
          {section === "tickets" && <TicketPane key={currentId} t={d.tickets.find((x) => x.reference === currentId)} back={() => setMobileDetail(false)}
            change={(id, c, patch) => update("tickets", id, patch, () => changeTicket(id, c))} />}
          {section === "volunteers" && <VolunteerPane key={currentId} v={d.volunteers.find((x) => x.reference === currentId)} back={() => setMobileDetail(false)}
            decide={(id, status) => update("volunteers", id, { status }, () => decideVolunteer(id, status))} />}
          {section === "recruitment" && (
            <RecruitmentApplicationPane
              key={currentId}
              app={d.recruitment.find((x) => x.reference === currentId)}
              positions={d.positions}
              back={() => setMobileDetail(false)}
              onUpdated={(ref, patch) =>
                setD((cur) => ({
                  ...cur,
                  recruitment: cur.recruitment.map((r) =>
                    r.reference === ref ? { ...r, ...patch } : r,
                  ),
                }))
              }
              say={say}
            />
          )}
          {section === "positions" && (
            <PositionsPane
              key={creatingPosition ? "new" : currentId}
              position={d.positions.find((x) => x.slug === currentId)}
              creating={creatingPosition}
              back={() => setMobileDetail(false)}
              onCancelCreate={() => setCreatingPosition(false)}
              onSaved={refresh}
              say={say}
            />
          )}
        </main>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-20 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm shadow-lg md:bottom-6 ${toast.bad ? "bg-ws-danger text-[#3d1a1a]" : "bg-ws-text text-ws-bg"}`}>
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
      <span className="flex flex-wrap items-center gap-2 rounded-md bg-ws-warn-bg px-2 py-1 text-sm">
        <span className="text-ws-warn">{confirmFor?.(asking)}</span>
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
          className={`flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors duration-75 ${value === s.id ? "bg-ws-highlight text-ws-on-accent" : "text-ws-muted hover:bg-ws-subtle hover:text-ws-text"}`}>
          <Dot status={s.id} /> {s.label}
        </button>
      ))}
    </span>
  );
}

type Run = () => Promise<{ ok: boolean; error?: string; message?: string } & Record<string, unknown>>;
type Save = (id: string, patch: Record<string, unknown>, run: Run) => Promise<boolean>;

const area = `${control} h-auto min-h-20 py-2 leading-6`;
const today = () => new Date().toISOString().slice(0, 10);

/** One stage of the review workflow, numbered in the order the workflow runs. */
function Stage({ n, title, done, children, aside }: { n: number; title: string; done?: boolean; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-lg border border-ws-line p-4">
      <h3 className="flex items-center justify-between gap-2 text-sm font-semibold">
        <span className="flex items-center gap-2">
          <span className={`grid size-5 place-items-center rounded-full text-[10px] tabular-nums ${done ? "bg-ws-success text-ws-bg" : "bg-ws-subtle text-ws-muted"}`}>{done ? <CheckIcon className="size-3" /> : n}</span>
          {title}
        </span>
        {aside}
      </h3>
      <div className="mt-3 grid gap-3">{children}</div>
    </section>
  );
}

function Segmented({ options, value, onChange, name }: { options: readonly { id: string; label: string }[]; value: string; onChange: (v: string) => void; name: string }) {
  return (
    <span role="radiogroup" aria-label={name} className="flex flex-wrap rounded-md border border-ws-line p-0.5">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={`flex h-7 flex-1 items-center justify-center rounded px-2 text-xs font-medium whitespace-nowrap transition-colors duration-75 ${value === o.id ? "bg-ws-highlight text-ws-on-accent" : "text-ws-muted hover:bg-ws-subtle hover:text-ws-text"}`}>
          {o.label}
        </button>
      ))}
    </span>
  );
}

const Note = ({ tone = "muted", children }: { tone?: "muted" | "warn"; children: ReactNode }) => (
  <p className={`text-xs leading-5 ${tone === "warn" ? "rounded-md bg-ws-warn-bg px-2 py-1.5 text-ws-warn" : "text-ws-muted"}`}>{children}</p>
);

function PaperPane({ p, uploadsOn, back, save, say, known }: { p?: Paper; uploadsOn: boolean; back: () => void; save: Save; say: (t: string, bad?: boolean) => void; known: Reviewer[] }) {
  const [sending, setSending] = useState(false);
  if (!p) return <Empty />;
  const mailto = `mailto:${p.email}?subject=${encodeURIComponent(`Your abstract ${p.reference}`)}`;
  const first = p.name.split(" ")[0];
  const track = p.assigned_track ?? p.track;
  const final = p.status === "accepted" || p.status === "declined";
  return (
    <>
      <PaneBar back={back} id={p.reference}>
        <a href={mailto} className={btn("secondary", "h-8")}><MailIcon /> Email</a>
      </PaneBar>
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-ws-muted"><Dot status={p.status} /> {label(SUBMISSION_STATUSES, p.status)}, {label(TRACKS, track)}</p>
        <h2 className="mt-3 max-w-3xl text-2xl leading-snug font-semibold tracking-[-0.015em] text-pretty">{p.title}</h2>
        <p className="mt-1.5 text-sm text-ws-muted">{[p.name, p.organisation, p.country].filter(Boolean).join(", ")}</p>
        {p.keywords && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Keywords">
            {p.keywords.split(",").map((k) => k.trim()).filter(Boolean).map((k) => (
              <li key={k} className="rounded-full border border-ws-line bg-ws-bg px-2.5 py-0.5 text-xs text-ws-text">{k}</li>
            ))}
          </ul>
        )}

        <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_26rem]">
          <div className="grid content-start gap-8">
            <section>
              <h3 className="flex items-baseline justify-between text-sm font-semibold">Abstract <span className="text-xs font-normal text-ws-muted tabular-nums">{words(p.abstract)} words</span></h3>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">{p.abstract}</p>
            </section>
            {p.coauthors && (
              <section>
                <h3 className="text-sm font-semibold">Co-authors or collaborators</h3>
                <p className="mt-2 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">{p.coauthors}</p>
              </section>
            )}
            {p.bio && (
              <section>
                <h3 className="text-sm font-semibold">Biography</h3>
                <p className="mt-2 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">{p.bio}</p>
              </section>
            )}
            <Props rows={[
              ["Email", <A key="e" href={mailto}>{p.email}</A>],
              ["Submitting as", label(CAPACITIES, p.capacity)],
              ["Organisation", p.organisation || "Not given"],
              ["Country", p.country || "Not given"],
              ["Format", label(FORMATS, p.format)],
              ["Submitted", fmt(p.created_at)],
              ...(p.decided_at ? [["Last decision", `${fmt(p.decided_at)}, ${p.decided_by}`] as [string, string]] : []),
              ...(p.confirmed_at ? [["Confirmed", fmt(p.confirmed_at)] as [string, string]] : []),
            ]} />
            <Messages p={p} uploadsOn={uploadsOn} save={save} />
          </div>

          <aside className="grid content-start gap-4" aria-label="Review workflow">
            <ScreeningStage p={p} save={save} />
            <TrackStage p={p} save={save} />
            <Stage n={3} title="Reviewers" done={p.reviews.length === 2 && p.reviews.every((r) => r.status === "completed")}>
              {REVIEW_SLOTS.map((s) => (
                <ReviewSlot key={s.slot} p={p} slot={s.slot} title={s.label} review={p.reviews.find((r) => r.slot === s.slot)} save={save} known={known} />
              ))}
            </Stage>
            <RecommendationStage p={p} save={save} />
            <Stage n={5} title="Final decision" done={final}>
              <Note>The Conference Director&apos;s decision. Accepting or declining emails {first}{uploadsOn ? ", and accepting sends an upload link" : ""}.</Note>
              <Decision statuses={DECISIONS} value={p.status === "revision" ? "under_review" : p.status} onPick={(s) => save(p.reference, { status: s }, () => decidePaper(p.reference, s))}
                confirmFor={(s) => (s === "accepted" ? `Accept and email ${first}?` : s === "declined" ? `Decline and email ${first}?` : null)} />
              {p.recommendation && !final && <Note>The track recommends: {label(RECOMMENDATIONS, p.recommendation)}.</Note>}
            </Stage>
            <RevisionStage p={p} save={save} />
            <Stage n={7} title="Final materials" done={Boolean(p.paper_pathname)}>
              {p.paper_pathname && p.paper_filename ? (
                <>
                  <p className="text-sm break-all">{p.paper_filename}</p>
                  <p className="text-xs text-ws-muted">{fileSize(p.paper_size ?? 0)}, {fmt(p.paper_uploaded_at)}</p>
                  <a href={`/admin/files/papers/${p.reference}`} className={btn("primary", "w-full")}><DownloadIcon /> Download PDF</a>
                </>
              ) : (
                <Note>{p.status === "accepted" ? "Not uploaded yet." : "Authors upload their file after acceptance."}</Note>
              )}
              {p.status === "accepted" && uploadsOn && (
                <button className={btn("secondary", "w-full")} disabled={sending}
                  onClick={async () => {
                    setSending(true);
                    const r = await resendUploadLink(p.reference).catch(() => ({ ok: false as const, error: "That did not send. Try again." }));
                    setSending(false);
                    say(r.ok ? (r.message ?? "Sent.") : r.error, !r.ok);
                  }}>
                  <MailIcon /> {sending ? "Sending…" : "Email a new upload link"}
                </button>
              )}
            </Stage>
          </aside>
        </div>
      </article>
    </>
  );
}

function ScreeningStage({ p, save }: { p: Paper; save: Save }) {
  const [value, setValue] = useState(p.screening);
  const [note, setNote] = useState(p.screening_note);
  const changed = value !== p.screening || note !== p.screening_note;
  return (
    <Stage n={1} title="Eligibility and relevance" done={p.screening !== "pending"}>
      <Segmented name="Screening" options={SCREENING} value={value} onChange={setValue} />
      <label className="sr-only" htmlFor={`screen-${p.reference}`}>Screening note</label>
      <textarea id={`screen-${p.reference}`} className={area} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note, if any (only the team sees it)" />
      {changed && <button className={btn("primary")} onClick={() => save(p.reference, { screening: value, screening_note: note }, () => screenPaper(p.reference, value, note))}>Save screening</button>}
    </Stage>
  );
}

function TrackStage({ p, save }: { p: Paper; save: Save }) {
  const id = `track-${p.reference}`;
  return (
    <Stage n={2} title="Track" done={p.screening === "eligible"}>
      <label htmlFor={id} className="text-xs text-ws-muted">Assigned track</label>
      <select id={id} className={control} value={p.assigned_track ?? p.track}
        onChange={(e) => { const t = e.target.value; save(p.reference, { assigned_track: t === p.track ? null : t }, () => assignTrack(p.reference, t)); }}>
        {TRACKS.map((t) => <option key={t.id} value={t.id}>{t.title}{t.id === p.track ? " (author's choice)" : ""}</option>)}
      </select>
      {p.assigned_track && <Note>Moved from {label(TRACKS, p.track)}, the author&apos;s choice.</Note>}
    </Stage>
  );
}

const emptyReview = (r?: Review): ReviewInput => ({
  reviewer_name: r?.reviewer_name ?? "", reviewer_email: r?.reviewer_email ?? "", status: r?.status ?? "pending",
  recommendation: r?.recommendation ?? "", comments: r?.comments ?? "", conflict: r?.conflict ?? false, conflict_note: r?.conflict_note ?? "",
});

function ReviewSlot({ p, slot, title, review, save, known }: { p: Paper; slot: number; title: string; review?: Review; save: Save; known: Reviewer[] }) {
  const [editing, setEditing] = useState(!review);
  const [f, setF] = useState<ReviewInput>(emptyReview(review));
  const set = (patch: Partial<ReviewInput>) => setF((cur) => ({ ...cur, ...patch }));
  const base = `rev-${p.reference}-${slot}`;
  const listId = `${base}-people`;

  if (!editing && review) {
    return (
      <div className="rounded-md border border-ws-line p-3">
        <p className="text-xs text-ws-muted">{title}</p>
        <p className="mt-0.5 text-sm font-medium">{review.reviewer_name}</p>
        {review.reviewer_email && <p className="text-xs break-all text-ws-muted">{review.reviewer_email}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <Dot status={review.status === "completed" ? "completed" : review.status === "ongoing" ? "ongoing" : "received"} /> {label(REVIEW_STATUSES, review.status)}
          {review.recommendation && <span className="text-ws-muted">, recommends {label(RECOMMENDATIONS, review.recommendation).toLowerCase()}</span>}
        </p>
        {review.comments && <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">{review.comments}</p>}
        {review.conflict && <div className="mt-2"><Note tone="warn">Conflict of interest declared{review.conflict_note ? `: ${review.conflict_note}` : ""}. Consider assigning someone else.</Note></div>}
        <div className="mt-3 flex gap-2">
          <button className={btn("secondary", "h-8")} onClick={() => { setF(emptyReview(review)); setEditing(true); }}>Update</button>
          <button className={btn("ghost", "h-8")} onClick={() => save(p.reference, { reviews: p.reviews.filter((r) => r.slot !== slot) }, () => removeReview(p.reference, slot))}>Remove</button>
        </div>
      </div>
    );
  }

  return (
    <form className="grid gap-2 rounded-md border border-dashed border-ws-line-strong p-3"
      onSubmit={(e) => {
        e.preventDefault();
        save(p.reference, {}, () => saveReview(p.reference, slot, f)).then((ok) => ok && setEditing(false));
      }}>
      <p className="text-xs font-medium text-ws-text">{title}</p>
      <label className="sr-only" htmlFor={`${base}-name`}>Reviewer name</label>
      <input id={`${base}-name`} className={control} list={listId} value={f.reviewer_name} placeholder="Reviewer's name" required
        onChange={(e) => { const v = e.target.value; const match = known.find((k) => k.name === v); set({ reviewer_name: v, ...(match && !f.reviewer_email ? { reviewer_email: match.email } : {}) }); }} />
      <datalist id={listId}>{known.map((k) => <option key={k.key} value={k.name}>{k.email}</option>)}</datalist>
      <label className="sr-only" htmlFor={`${base}-email`}>Reviewer email</label>
      <input id={`${base}-email`} type="email" className={control} value={f.reviewer_email} placeholder="Email (optional)" onChange={(e) => set({ reviewer_email: e.target.value })} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-ws-muted" htmlFor={`${base}-status`}>Status</label>
          <select id={`${base}-status`} className={control} value={f.status} onChange={(e) => set({ status: e.target.value })}>
            {REVIEW_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-ws-muted" htmlFor={`${base}-rec`}>Recommendation</label>
          <select id={`${base}-rec`} className={control} value={f.recommendation} onChange={(e) => set({ recommendation: e.target.value })}>
            <option value="">None yet</option>
            {RECOMMENDATIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>
      </div>
      <label className="sr-only" htmlFor={`${base}-comments`}>Assessment</label>
      <textarea id={`${base}-comments`} className={area} rows={3} value={f.comments} placeholder="Assessment notes" onChange={(e) => set({ comments: e.target.value })} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.conflict} onChange={(e) => set({ conflict: e.target.checked })} className="size-4 accent-[#fca5a5]" />
        Conflict of interest declared
      </label>
      {f.conflict && (
        <>
          <label className="sr-only" htmlFor={`${base}-conflict`}>Conflict details</label>
          <input id={`${base}-conflict`} className={control} value={f.conflict_note} placeholder="What the conflict is" onChange={(e) => set({ conflict_note: e.target.value })} />
        </>
      )}
      <div className="flex gap-2">
        <button type="submit" className={btn("primary", "h-8")}>{review ? "Save" : "Assign reviewer"}</button>
        {review && <button type="button" className={btn("ghost", "h-8")} onClick={() => setEditing(false)}>Cancel</button>}
      </div>
    </form>
  );
}

function RecommendationStage({ p, save }: { p: Paper; save: Save }) {
  const [rec, setRec] = useState(p.recommendation);
  const [note, setNote] = useState(p.recommendation_note);
  const changed = rec !== p.recommendation || note !== p.recommendation_note;
  const id = `rec-${p.reference}`;
  return (
    <Stage n={4} title="Track recommendation" done={Boolean(p.recommendation)}>
      {p.reviews.length > 0 && (
        <ul className="grid gap-1 text-xs text-ws-muted">
          {p.reviews.map((r) => (
            <li key={r.slot}>{REVIEW_SLOTS.find((s) => s.slot === r.slot)!.label}: {r.recommendation ? label(RECOMMENDATIONS, r.recommendation) : "no recommendation yet"}</li>
          ))}
        </ul>
      )}
      <label htmlFor={id} className="text-xs text-ws-muted">Consolidated recommendation to the Conference Director</label>
      <select id={id} className={control} value={rec} onChange={(e) => setRec(e.target.value)}>
        <option value="">Not yet</option>
        {RECOMMENDATIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
      </select>
      <label className="sr-only" htmlFor={`${id}-note`}>Recommendation note</label>
      <textarea id={`${id}-note`} className={area} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why, in a sentence or two" />
      {changed && <button className={btn("primary")} onClick={() => save(p.reference, { recommendation: rec, recommendation_note: note }, () => recommendPaper(p.reference, rec, note))}>{rec ? "Send to the Conference Director" : "Clear the recommendation"}</button>}
      {p.recommended_at && !changed && <Note>Sent {fmt(p.recommended_at)} by {p.recommended_by}.</Note>}
    </Stage>
  );
}

function RevisionStage({ p, save }: { p: Paper; save: Save }) {
  const [note, setNote] = useState("");
  const [due, setDue] = useState("");
  const final = p.status === "accepted" || p.status === "declined";
  const id = `revise-${p.reference}`;
  return (
    <Stage n={6} title="Revisions" done={Boolean(p.revision_received_at)}>
      {p.revision_requested_at && (
        <div className="rounded-md bg-ws-subtle p-3 text-sm">
          <p className="text-xs text-ws-muted">Requested {fmt(p.revision_requested_at)}{p.revision_due && `, due ${p.revision_due}`}</p>
          <p className="mt-1 leading-6 whitespace-pre-wrap">{p.revision_note}</p>
          <p className="mt-2 text-xs text-ws-muted">{p.revision_received_at ? `Received ${fmt(p.revision_received_at)}` : "Not received yet"}</p>
        </div>
      )}
      {p.status === "revision" ? (
        <button className={btn("primary")} onClick={() => save(p.reference, { status: "under_review", revision_received_at: new Date().toISOString() }, () => markRevisionReceived(p.reference))}>
          Mark the revision as received
        </button>
      ) : final ? (
        <Note>{p.revision_requested_at ? "This submission has a final decision." : "No revisions were requested."}</Note>
      ) : (
        <form className="grid gap-2" onSubmit={(e) => {
          e.preventDefault();
          save(p.reference, {}, () => requestRevision(p.reference, note, due)).then((ok) => { if (ok) { setNote(""); setDue(""); } });
        }}>
          <label htmlFor={id} className="text-xs text-ws-muted">Changes to ask {p.name.split(" ")[0]} for</label>
          <textarea id={id} className={area} rows={3} value={note} onChange={(e) => setNote(e.target.value)} required />
          <label htmlFor={`${id}-due`} className="text-xs text-ws-muted">Due by</label>
          <input id={`${id}-due`} type="date" min={today()} className={control} value={due} onChange={(e) => setDue(e.target.value)} required />
          <button type="submit" className={btn("secondary")} disabled={!note.trim() || !due}><MailIcon /> Email the revision request</button>
        </form>
      )}
    </Stage>
  );
}

// The wording is always the team's own. Bracketed parts must be replaced before anything is sent.
const TEMPLATES: Record<"clarification" | "instructions" | "confirmation", (p: Paper) => string> = {
  clarification: () => "Please reply to this email with [what is missing or unclear].",
  instructions: (p) => `Your submission is accepted as a ${label(FORMATS, p.format).toLowerCase()}. To prepare, please [what to prepare, the length or size, the file type and the deadline].`,
  confirmation: () => "Your presentation is confirmed for [session, date and time]. [Venue and arrival details.]",
};

function Messages({ p, uploadsOn, save }: { p: Paper; uploadsOn: boolean; save: Save }) {
  const kinds = (p.status === "accepted" ? ["clarification", "instructions", "confirmation"] : ["clarification"]) as (keyof typeof TEMPLATES)[];
  const [kind, setKind] = useState<keyof typeof TEMPLATES | "">("");
  const [text, setText] = useState("");
  const [upload, setUpload] = useState(false);
  const [error, setError] = useState("");
  const start = (k: keyof typeof TEMPLATES) => { setKind(k); setText(TEMPLATES[k](p)); setUpload(k === "instructions" && uploadsOn); setError(""); };
  const id = `msg-${p.reference}`;
  return (
    <section>
      <h3 className="text-sm font-semibold">Emails to {p.name.split(" ")[0]}</h3>
      <ol className="mt-3 grid gap-2">
        {p.messages.map((m) => (
          <li key={m.id} className="rounded-md border border-ws-line px-3 py-2 text-sm">
            <p className="flex flex-wrap justify-between gap-x-3 text-xs text-ws-muted"><span>{label(MESSAGE_KINDS, m.kind)}</span><span className="tabular-nums">{fmt(m.sent_at)}</span></p>
            <p className="mt-0.5 font-medium">{m.subject}</p>
            {m.body && m.kind !== "decision" && <p className="mt-1 line-clamp-3 leading-6 whitespace-pre-wrap text-ws-muted">{m.body}</p>}
            <p className="mt-1 text-xs text-ws-muted">By {m.sent_by}</p>
          </li>
        ))}
        {!p.messages.length && <li className="text-sm text-ws-muted">No emails recorded yet.</li>}
      </ol>
      {kind ? (
        <form className="mt-4 grid gap-2 rounded-lg border border-ws-line p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (/\[[^\]]*\]/.test(text)) { setError("Replace the parts in square brackets before sending."); return; }
            save(p.reference, {}, () => sendWorkflowMessage(p.reference, kind, text, upload)).then((ok) => ok && setKind(""));
          }}>
          <label htmlFor={id} className="text-sm font-medium">{label(MESSAGE_KINDS, kind)}</label>
          <textarea id={id} className={area} rows={6} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
          {error && <p id={`${id}-error`} className="text-xs text-ws-danger">{error}</p>}
          {kind === "instructions" && uploadsOn && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={upload} onChange={(e) => setUpload(e.target.checked)} className="size-4 accent-[#5ce1e6]" />
              Include a link to upload their file (any earlier link stops working)
            </label>
          )}
          <Note>The email adds the reference, title, track and format, and asks them to reply with any questions.</Note>
          <div className="flex gap-2">
            <button type="submit" className={btn("primary", "h-8")}><MailIcon /> Send to {p.email}</button>
            <button type="button" className={btn("ghost", "h-8")} onClick={() => setKind("")}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {kinds.map((k) => (
            <button key={k} className={btn("secondary", "h-8")} onClick={() => start(k)}>
              {k === "clarification" ? "Ask for clarification" : k === "instructions" ? (p.instructions_sent_at ? "Send instructions again" : "Send instructions") : p.confirmed_at ? "Confirm again" : "Confirm presentation"}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ReviewerPane({ r, back, open }: { r?: Reviewer; back: () => void; open: (reference: string) => void }) {
  if (!r) return <div className="grid flex-1 place-items-center px-6 text-center text-sm text-ws-muted">Nobody is assigned yet. Open a paper and add its two reviewers.</div>;
  return (
    <>
      <PaneBar back={back} id={`${r.items.length} assigned`}>
        {r.email && <a href={`mailto:${r.email}`} className={btn("secondary", "h-8")}><MailIcon /> Email</a>}
      </PaneBar>
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        <h2 className="text-2xl font-semibold tracking-[-0.015em]">{r.name}</h2>
        <p className="mt-1 text-sm text-ws-muted">{r.email || "No email recorded"}</p>
        <ul className="mt-8 grid max-w-3xl gap-3">
          {r.items.map((i) => (
            <li key={`${i.reference}-${i.slot}`}>
              <button onClick={() => open(i.reference)} className="block w-full rounded-lg border border-ws-line p-4 text-left transition-colors duration-75 hover:bg-ws-subtle/70">
                <span className="flex flex-wrap justify-between gap-2 text-xs text-ws-muted">
                  <span>{i.reference}, {REVIEW_SLOTS.find((s) => s.slot === i.slot)!.label.toLowerCase()}</span>
                  <span>{label(TRACKS, i.paper.assigned_track ?? i.paper.track)}</span>
                </span>
                <span className="mt-1 block text-sm font-medium">{i.paper.title}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-ws-muted">
                  <Dot status={i.status === "completed" ? "completed" : i.status === "ongoing" ? "ongoing" : "received"} /> {label(REVIEW_STATUSES, i.status)}
                  {i.recommendation && `, recommends ${label(RECOMMENDATIONS, i.recommendation).toLowerCase()}`}
                </span>
                {i.conflict && <span className="mt-2 block"><Note tone="warn">Conflict of interest declared{i.conflict_note ? `: ${i.conflict_note}` : ""}</Note></span>}
              </button>
            </li>
          ))}
        </ul>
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
        {t.status === "pending" && !cancelled && <p className="mt-2 text-xs text-ws-warn">Payment has not been confirmed for this order.</p>}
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
