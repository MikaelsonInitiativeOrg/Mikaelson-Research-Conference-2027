import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PAGE_SIZE } from "@/lib/admin/data";

/** Shared pieces for the admin workspace: dates, the page bar, tables, status pills, paging and property lists. */

const TZ = "Africa/Lagos";
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ, timeZoneName: "short" });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ });

export const fmtDate = (d: Date | string | null) => (d ? longDate.format(new Date(d)) : "");
export const fmtShort = (d: Date | string | null) => (d ? shortDate.format(new Date(d)) : "");

export const money = (amount: number | null, currency: string) =>
  amount === null ? "No price yet" : new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

/** The bar at the top of each page: where you are, and the page's actions. */
export function PageBar({ crumbs, actions }: { crumbs: { label: string; href?: string }[]; actions?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ws-line bg-ws-panel/90 px-4 py-2.5 backdrop-blur sm:px-6">
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={i} className="flex min-w-0 items-center gap-1.5">
                {i > 0 && <ChevronIcon className="size-3.5 shrink-0 text-ws-muted/70" />}
                {c.href && !last ? (
                  <Link href={c.href} className="text-ws-muted hover:text-ws-text">{c.label}</Link>
                ) : (
                  <span className={`truncate ${last ? "font-medium text-ws-text" : "text-ws-muted"}`} aria-current={last ? "page" : undefined}>{c.label}</span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PageBody({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={`mx-auto w-full px-4 py-6 sm:px-6 ${wide ? "max-w-7xl" : "max-w-6xl"}`}>{children}</div>;
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-xl font-semibold tracking-[-0.01em] text-ws-text">{title}</h1>
      {children && <p className="mt-1 text-sm text-ws-muted">{children}</p>}
    </div>
  );
}

const DOTS: Record<string, string> = {
  received: "bg-[#a1a1aa]",
  under_review: "bg-[#2e90fa]",
  accepted: "bg-[#12b76a]",
  declined: "bg-[#f04438]",
  reserved: "bg-[#a1a1aa]",
  pending: "bg-[#f79009]",
  paid: "bg-[#12b76a]",
  cancelled: "bg-[#f04438]",
  checked: "bg-ws-accent",
};

export function Status({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ws-line bg-ws-panel px-2 py-0.5 text-xs font-medium whitespace-nowrap text-ws-text">
      <span className={`size-1.5 rounded-full ${DOTS[tone] ?? DOTS.received}`} aria-hidden="true" />
      {children}
    </span>
  );
}

/** A table in a panel. It scrolls sideways inside the panel on a phone, never the page. */
export function Table({ head, children, empty, emptyText = "Nothing here yet." }: { head: (string | { label: string; className?: string })[]; children: ReactNode; empty?: boolean; emptyText?: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-ws-line bg-ws-panel shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-ws-line bg-ws-subtle/60">
              {head.map((h) => {
                const { label, className = "" } = typeof h === "string" ? { label: h } : h;
                return <th key={label} scope="col" className={`h-9 px-3 text-xs font-medium whitespace-nowrap text-ws-muted first:pl-4 last:pr-4 ${className}`}>{label}</th>;
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-ws-line">{children}</tbody>
        </table>
      </div>
      {empty && <p className="px-4 py-12 text-center text-sm text-ws-muted">{emptyText}</p>}
    </div>
  );
}

export const cell = "h-11 px-3 py-2 align-middle first:pl-4 last:pr-4";
export const row = "transition-colors duration-100 hover:bg-ws-subtle/70";

export function Pager({ page, total, params }: { page: number; total: number; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => {
    const search = new URLSearchParams(Object.entries({ ...params, page: p > 1 ? String(p) : undefined }).filter(([, v]) => v) as [string, string][]);
    const s = search.toString();
    return s ? `?${s}` : "?";
  };
  const first = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(total, page * PAGE_SIZE);
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-ws-muted">
      <p className="tabular-nums">{total ? `${first}–${last} of ${total}` : "0 results"}</p>
      {pages > 1 && (
        <div className="flex gap-2">
          {page > 1 && <Link className={btn("secondary")} href={href(page - 1)}>Previous</Link>}
          {page < pages && <Link className={btn("secondary")} href={href(page + 1)}>Next</Link>}
        </div>
      )}
    </div>
  );
}

/** Label and value pairs, like the properties panel of a document. */
export function Properties({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-y-3 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-3">
          <dt className="text-ws-muted">{k}</dt>
          <dd className="min-w-0 break-words text-ws-text">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, children, className = "", action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`rounded-lg border border-ws-line bg-ws-panel shadow-[0_1px_2px_rgb(0_0_0/0.03)] ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-ws-line px-4 py-3">
          <h2 className="text-sm font-semibold text-ws-text">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const exportHref = (kind: string, params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return `/admin/export/${kind}${s ? `?${s}` : ""}`;
};

/** Reads ?q=&status=&page= from a page's search params. */
export function readFilters(sp: Record<string, string | string[] | undefined>) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const page = Number.parseInt(one(sp.page) ?? "1", 10);
  return { q: one(sp.q), status: one(sp.status), page: Number.isFinite(page) && page > 0 ? page : 1 };
}
