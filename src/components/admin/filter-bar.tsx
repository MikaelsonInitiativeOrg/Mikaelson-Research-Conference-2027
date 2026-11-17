"use client";

import Link from "next/link";
import { SearchIcon } from "@/components/admin/icons";
import { btn, control } from "@/components/admin/styles";

/**
 * Search and status filter. A plain GET form, so a filtered view is a link that can be shared.
 * Enter runs the search; choosing a status applies it straight away.
 */
export function FilterBar({ q, status, statuses, placeholder }: { q?: string; status?: string; statuses?: readonly { id: string; label: string }[]; placeholder: string }) {
  return (
    <form role="search" className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative sm:max-w-sm sm:flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ws-muted" />
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder={placeholder} className={`${control} pl-9`} />
      </div>
      {statuses && (
        <>
          <label htmlFor="status" className="sr-only">Status</label>
          <select
            id="status" name="status" defaultValue={status ?? ""}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            className={`${control} sm:w-44`}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </>
      )}
      <button className="sr-only">Search</button>
      {(q || status) && <Link href="?" className={btn("ghost")}>Clear filters</Link>}
    </form>
  );
}
