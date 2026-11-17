import type { Metadata } from "next";
import Link from "next/link";
import { checkIn } from "@/app/admin/actions";
import { FilterBar } from "@/components/admin/filter-bar";
import { CheckIcon, DownloadIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, PageBody, Pager, Status, Table, cell, exportHref, fmtShort, money, readFilters, row } from "@/components/admin/ui";
import { TICKET_FILTERS, TICKET_STATUSES, listTickets, statusLabel } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Tickets" };

export default async function TicketsPage({ searchParams }: PageProps<"/admin/tickets">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listTickets(f);

  return (
    <>
      <PageBar
        crumbs={[{ label: "Tickets" }]}
        actions={<a href={exportHref("tickets", { q: f.q, status: f.status })} className={btn("secondary")} download><DownloadIcon /> Export CSV</a>}
      />
      <PageBody wide>
        <FilterBar q={f.q} status={f.status} statuses={TICKET_FILTERS} placeholder="Search name, email or reference" />
        <Table
          head={["Name", "Reference", { label: "Admits", className: "text-right" }, "Amount", "Ordered", "Status", { label: "Door", className: "text-right" }]}
          empty={!rows.length}
          emptyText={f.q || f.status ? "No tickets match these filters." : "No tickets yet."}
        >
          {rows.map((t) => (
            <tr key={t.reference} className={row}>
              <td className={`${cell} max-w-[16rem]`}>
                <Link href={`/admin/tickets/${t.reference}`} className="block truncate font-medium text-ws-text hover:underline hover:underline-offset-2">{t.name}</Link>
                <span className="block truncate text-xs text-ws-muted">{t.email}</span>
              </td>
              <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{t.reference}</td>
              <td className={`${cell} text-right tabular-nums`}>{t.quantity}</td>
              <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{money(t.amount, t.currency)}</td>
              <td className={`${cell} whitespace-nowrap text-ws-muted tabular-nums`}>{fmtShort(t.created_at)}</td>
              <td className={cell}><Status tone={t.status}>{statusLabel(TICKET_STATUSES, t.status)}</Status></td>
              <td className={`${cell} text-right`}>
                {t.checked_in_at ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ws-accent"><CheckIcon className="size-3.5" /> Checked in</span>
                ) : t.status === "cancelled" ? (
                  <span className="text-xs text-ws-muted">Not admitted</span>
                ) : (
                  <form action={checkIn}>
                    <input type="hidden" name="reference" value={t.reference} />
                    <button className={btn("secondary", "h-7 px-2.5 text-xs")}>Check in</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
        <Pager page={page} total={total} params={{ q: f.q, status: f.status }} />
      </PageBody>
    </>
  );
}
