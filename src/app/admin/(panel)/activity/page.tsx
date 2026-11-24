import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { PageBar, PageBody, Pager, Table, cell, fmtShort, readFilters, row } from "@/components/admin/ui";
import { listActivity } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Activity" };

const linkFor = (reference: string) =>
  reference.startsWith("MIRC27-T-") ? `/admin/tickets/${reference}`
    : reference.startsWith("MIRC27-V-") ? `/admin/volunteers/${reference}`
    : reference ? `/admin/papers/${reference}` : null;

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listActivity(f);

  return (
    <>
      <PageBar crumbs={[{ label: "Activity" }]} />
      <PageBody>
        <FilterBar q={f.q} placeholder="Search person, action or reference" />
        <Table head={["What", "Record", "Who", "When"]} empty={!rows.length} emptyText="No sign-ins or changes yet.">
          {rows.map((r, i) => {
            const href = linkFor(r.reference);
            return (
              <tr key={i} className={row}>
                <td className={cell}>
                  <span className="text-ws-text">{r.action}</span>
                  {r.detail && <span className="block text-xs text-ws-muted">{r.detail}</span>}
                </td>
                <td className={`${cell} whitespace-nowrap tabular-nums`}>
                  {href ? <Link href={href} className="text-ws-muted hover:text-ws-text hover:underline hover:underline-offset-2">{r.reference}</Link> : null}
                </td>
                <td className={`${cell} max-w-[16rem] truncate text-ws-muted`}>{r.email}</td>
                <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{fmtShort(r.at)}</td>
              </tr>
            );
          })}
        </Table>
        <Pager page={page} total={total} params={{ q: f.q }} />
      </PageBody>
    </>
  );
}
