import type { Metadata } from "next";
import { PageTitle, Pager, SearchBar, Table, cell, fmtDate, readFilters } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { listInterest } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Interest list" };

export default async function InterestPage({ searchParams }: PageProps<"/admin/interest">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listInterest(f);
  const exportHref = `/admin/export/interest${f.q ? `?q=${encodeURIComponent(f.q)}` : ""}`;

  return (
    <>
      <PageTitle title="Interest list" actions={<a href={exportHref} className={buttonClass("outline")} download>Export to CSV</a>}>
        People who asked to hear when the dates, venue and registration are announced.
      </PageTitle>
      <SearchBar q={f.q} placeholder="Search by email" />
      <Table head={["Email", "Signed up"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.email} className="hover:bg-parchment-soft">
            <td className={`${cell} break-all`}><a href={`mailto:${r.email}`} className="text-teal underline-offset-4 hover:underline">{r.email}</a></td>
            <td className={`${cell} whitespace-nowrap`}>{fmtDate(r.created_at)}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} total={total} params={{ q: f.q }} />
    </>
  );
}
