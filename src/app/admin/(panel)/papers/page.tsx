import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageTitle, Pager, SearchBar, Table, cell, fmtDate, readFilters } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { SUBMISSION_STATUSES, listSubmissions, statusLabel } from "@/lib/admin/data";
import { CAPACITIES, TRACKS } from "@/lib/content";

export const metadata: Metadata = { title: "Papers" };

const name = (list: { id: string; label?: string; title?: string }[], id: string) => {
  const item = list.find((x) => x.id === id);
  return item?.title ?? item?.label ?? id;
};

export default async function PapersPage({ searchParams }: PageProps<"/admin/papers">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listSubmissions(f);
  const exportHref = `/admin/export/papers?${new URLSearchParams(Object.entries({ q: f.q, status: f.status }).filter(([, v]) => v) as [string, string][])}`;

  return (
    <>
      <PageTitle
        title="Papers"
        actions={<a href={exportHref} className={buttonClass("outline")} download>Export to CSV</a>}
      >
        Every abstract sent through the submit page. Open one to read it and record a decision.
      </PageTitle>

      <SearchBar q={f.q} status={f.status} statuses={SUBMISSION_STATUSES} placeholder="Search by title, name, email, organisation or reference" />

      <Table head={["Paper", "Author", "Track", "Submitted", "Status"]} empty={!rows.length}>
        {rows.map((p) => (
          <tr key={p.reference} className="hover:bg-parchment-soft">
            <td className={`${cell} max-w-[22rem]`}>
              <Link href={`/admin/papers/${p.reference}`} className="font-semibold text-teal underline-offset-4 hover:underline">{p.title}</Link>
              <span className="mt-0.5 block text-sm text-ink-muted">{p.reference}</span>
            </td>
            <td className={cell}>
              {p.name}
              <span className="block text-sm break-all text-ink-muted">{p.email}</span>
              <span className="block text-sm text-ink-muted">{name(CAPACITIES, p.capacity)}</span>
            </td>
            <td className={`${cell} max-w-[14rem]`}>{name(TRACKS, p.track)}</td>
            <td className={`${cell} whitespace-nowrap`}>{fmtDate(p.created_at)}</td>
            <td className={cell}><Badge tone={p.status}>{statusLabel(SUBMISSION_STATUSES, p.status)}</Badge></td>
          </tr>
        ))}
      </Table>
      <Pager page={page} total={total} params={{ q: f.q, status: f.status }} />
    </>
  );
}
