import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { control } from "@/components/admin/control";
import { PAGE_SIZE } from "@/lib/admin/data";

/** Shared pieces for the admin area: dates, page titles, the search bar, tables, badges and paging. */

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos", timeZoneName: "short",
});
export const fmtDate = (d: Date | string | null) => (d ? dateFormat.format(new Date(d)) : "");

export const money = (amount: number | null, currency: string) =>
  amount === null ? "No price yet" : new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);


export function PageTitle({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[2rem] leading-tight font-bold text-teal">{title}</h1>
        {children && <div className="mt-1 text-base text-ink-muted">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** A plain GET form, so a search or filter is a link that can be shared or bookmarked. */
export function SearchBar({ q, status, statuses, placeholder }: { q?: string; status?: string; statuses?: readonly { id: string; label: string }[]; placeholder: string }) {
  return (
    <form className="mt-6 flex flex-col gap-2 sm:flex-row" role="search">
      <label className="sr-only" htmlFor="q">Search</label>
      <input id="q" name="q" type="search" defaultValue={q} placeholder={placeholder} className={`${control} sm:flex-1`} />
      {statuses && (
        <>
          <label className="sr-only" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status ?? ""} className={`${control} sm:w-52`}>
            <option value="">Every status</option>
            {statuses.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </>
      )}
      <button className={buttonClass("primary")}>Search</button>
      {(q || status) && (
        <Link href="?" className={buttonClass("outline")}>Clear</Link>
      )}
    </form>
  );
}

const TONES: Record<string, string> = {
  received: "bg-parchment text-teal ring-teal/20",
  under_review: "bg-[#dff4f5] text-teal ring-lagoon/30",
  accepted: "bg-[#dcefdc] text-[#1d5a26] ring-[#1d5a26]/25",
  declined: "bg-[#f6e1de] text-[#8c2318] ring-[#8c2318]/25",
  reserved: "bg-parchment text-teal ring-teal/20",
  pending: "bg-yellow/60 text-teal ring-teal/25",
  paid: "bg-[#dcefdc] text-[#1d5a26] ring-[#1d5a26]/25",
  cancelled: "bg-[#f6e1de] text-[#8c2318] ring-[#8c2318]/25",
  checked: "bg-teal text-parchment ring-teal",
};

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ring-1 ring-inset ${TONES[tone] ?? TONES.received}`}>
      {children}
    </span>
  );
}

/** A table that scrolls sideways on its own on a phone, never the page. */
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-teal/15 bg-paper">
      <table className="w-full min-w-[44rem] border-collapse text-left text-[0.95rem]">
        <thead>
          <tr className="border-b border-teal/15 bg-parchment-soft text-sm text-ink-muted">
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-teal/10">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-ink-muted">Nothing matches yet.</p>}
    </div>
  );
}

export const cell = "px-4 py-3 align-top";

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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[0.95rem] text-ink-muted">
      <p>{total ? `Showing ${first} to ${last} of ${total}` : "No records"}</p>
      {pages > 1 && (
        <div className="flex gap-2">
          {page > 1 && <Link className={buttonClass("outline")} href={href(page - 1)}>Previous</Link>}
          {page < pages && <Link className={buttonClass("outline")} href={href(page + 1)}>Next</Link>}
        </div>
      )}
    </div>
  );
}

export function Detail({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-teal/10 rounded-2xl border border-teal/15 bg-paper">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
          <dt className="text-[0.95rem] text-ink-muted">{k}</dt>
          <dd className="min-w-0 font-semibold break-words text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Reads ?q=&status=&page= from a page's search params. */
export function readFilters(sp: Record<string, string | string[] | undefined>) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const page = Number.parseInt(one(sp.page) ?? "1", 10);
  return { q: one(sp.q), status: one(sp.status), page: Number.isFinite(page) && page > 0 ? page : 1 };
}
