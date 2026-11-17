import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, Pager, SearchBar, Table, cell, fmtDate, readFilters } from "@/components/admin/ui";
import { listActivity } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Activity" };

const linkFor = (reference: string) =>
  reference.startsWith("MIRC27-T-") ? `/admin/tickets/${reference}` : reference ? `/admin/papers/${reference}` : null;

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listActivity(f);

  return (
    <>
      <PageTitle title="Activity">Every sign-in and every change made in the admin, and who made it.</PageTitle>
      <SearchBar q={f.q} placeholder="Search by person, action or reference" />
      <Table head={["When", "Who", "What", "Record"]} empty={!rows.length}>
        {rows.map((r, i) => {
          const href = linkFor(r.reference);
          return (
            <tr key={i}>
              <td className={`${cell} whitespace-nowrap`}>{fmtDate(r.at)}</td>
              <td className={`${cell} break-all`}>{r.email}</td>
              <td className={cell}>
                {r.action}
                {r.detail && <span className="block text-sm text-ink-muted">{r.detail}</span>}
              </td>
              <td className={`${cell} whitespace-nowrap`}>
                {href ? <Link href={href} className="text-lagoon underline underline-offset-4">{r.reference}</Link> : null}
              </td>
            </tr>
          );
        })}
      </Table>
      <Pager page={page} total={total} params={{ q: f.q }} />
    </>
  );
}
