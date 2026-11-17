import type { Metadata } from "next";
import { FilterBar } from "@/components/admin/filter-bar";
import { DownloadIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, PageBody, Pager, Table, cell, exportHref, fmtShort, readFilters, row } from "@/components/admin/ui";
import { listInterest } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Interest list" };

export default async function InterestPage({ searchParams }: PageProps<"/admin/interest">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listInterest(f);

  return (
    <>
      <PageBar
        crumbs={[{ label: "Interest list" }]}
        actions={<a href={exportHref("interest", { q: f.q })} className={btn("secondary")} download><DownloadIcon /> Export CSV</a>}
      />
      <PageBody>
        <FilterBar q={f.q} placeholder="Search emails" />
        <Table head={["Email", "Signed up"]} empty={!rows.length} emptyText={f.q ? "No emails match." : "Nobody has signed up yet."}>
          {rows.map((r) => (
            <tr key={r.email} className={row}>
              <td className={`${cell} break-all`}><a href={`mailto:${r.email}`} className="text-ws-text hover:underline hover:underline-offset-2">{r.email}</a></td>
              <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{fmtShort(r.created_at)}</td>
            </tr>
          ))}
        </Table>
        <Pager page={page} total={total} params={{ q: f.q }} />
      </PageBody>
    </>
  );
}
