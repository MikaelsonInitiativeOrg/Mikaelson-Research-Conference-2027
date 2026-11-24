import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { DownloadIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, PageBody, Pager, Status, Table, cell, exportHref, fmtShort, readFilters, row } from "@/components/admin/ui";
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

  return (
    <>
      <PageBar
        crumbs={[{ label: "Papers" }]}
        actions={<a href={exportHref("papers", { q: f.q, status: f.status })} className={btn("secondary")} download><DownloadIcon /> Export CSV</a>}
      />
      <PageBody wide>
        <FilterBar q={f.q} status={f.status} statuses={SUBMISSION_STATUSES} placeholder="Search papers" />
        <Table
          head={["Title", "Author", "Track", "Submitted", "Status"]}
          empty={!rows.length}
          emptyText={f.q || f.status ? "No papers match these filters." : "No papers yet. They appear here as soon as someone submits."}
        >
          {rows.map((p) => (
            <tr key={p.reference} className={row}>
              <td className={`${cell} max-w-[26rem]`}>
                <Link href={`/admin/papers/${p.reference}`} className="block truncate font-medium text-ws-text hover:underline hover:underline-offset-2">{p.title}</Link>
                <span className="flex items-center gap-2 text-xs text-ws-muted">
                  {p.reference}
                  {p.paper_pathname && <span className="rounded border border-ws-line px-1 text-[10px] font-medium text-ws-text">PDF</span>}
                </span>
              </td>
              <td className={`${cell} max-w-[14rem]`}>
                <span className="block truncate text-ws-text">{p.name}</span>
                <span className="block truncate text-xs text-ws-muted">{name(CAPACITIES, p.capacity)}</span>
              </td>
              <td className={`${cell} max-w-[14rem] truncate text-ws-muted`}>{name(TRACKS, p.track)}</td>
              <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{fmtShort(p.created_at)}</td>
              <td className={cell}><Status tone={p.status}>{statusLabel(SUBMISSION_STATUSES, p.status)}</Status></td>
            </tr>
          ))}
        </Table>
        <Pager page={page} total={total} params={{ q: f.q, status: f.status }} />
      </PageBody>
    </>
  );
}
