import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { DownloadIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, PageBody, Pager, Status, Table, cell, exportHref, fmtShort, readFilters, row } from "@/components/admin/ui";
import { VOLUNTEER_STATUSES, listVolunteers, statusLabel } from "@/lib/admin/data";
import { roleName } from "@/lib/volunteers";

export const metadata: Metadata = { title: "Volunteers" };

export default async function VolunteersPage({ searchParams }: PageProps<"/admin/volunteers">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listVolunteers(f);

  return (
    <>
      <PageBar
        crumbs={[{ label: "Volunteers" }]}
        actions={<a href={exportHref("volunteers", { q: f.q, status: f.status })} className={btn("secondary")} download><DownloadIcon /> Export CSV</a>}
      />
      <PageBody wide>
        <FilterBar q={f.q} status={f.status} statuses={VOLUNTEER_STATUSES} placeholder="Search name, email, city or reference" />
        <Table
          head={["Name", "Area", "City", { label: "Hours a week", className: "text-right" }, "Applied", "Status"]}
          empty={!rows.length}
          emptyText={f.q || f.status ? "No applications match these filters." : "No volunteer applications yet."}
        >
          {rows.map((v) => (
            <tr key={v.reference} className={row}>
              <td className={`${cell} max-w-[16rem]`}>
                <Link href={`/admin/volunteers/${v.reference}`} className="block truncate font-medium text-ws-text hover:underline hover:underline-offset-2">{v.name}</Link>
                <span className="flex items-center gap-2 text-xs text-ws-muted">
                  <span className="truncate">{v.email}</span>
                  {v.cv_pathname && <span className="shrink-0 rounded border border-ws-line px-1 text-[10px] font-medium text-ws-text">CV</span>}
                </span>
              </td>
              <td className={`${cell} max-w-[14rem] truncate`}>{roleName(v.role, v.custom_role)}</td>
              <td className={`${cell} max-w-[10rem] truncate text-ws-muted`}>{v.location}</td>
              <td className={`${cell} text-right tabular-nums`}>{v.hours_per_week}</td>
              <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{fmtShort(v.created_at)}</td>
              <td className={cell}><Status tone={v.status}>{statusLabel(VOLUNTEER_STATUSES, v.status)}</Status></td>
            </tr>
          ))}
        </Table>
        <Pager page={page} total={total} params={{ q: f.q, status: f.status }} />
      </PageBody>
    </>
  );
}
