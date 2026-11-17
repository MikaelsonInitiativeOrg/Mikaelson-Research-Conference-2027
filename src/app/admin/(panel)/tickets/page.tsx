import type { Metadata } from "next";
import Link from "next/link";
import { checkIn } from "@/app/admin/actions";
import { Badge, PageTitle, Pager, SearchBar, Table, cell, fmtDate, money, readFilters } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { TICKET_FILTERS, TICKET_STATUSES, listTickets, statusLabel } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Tickets" };

export default async function TicketsPage({ searchParams }: PageProps<"/admin/tickets">) {
  const f = readFilters(await searchParams);
  const { rows, total, page } = await listTickets(f);
  const exportHref = `/admin/export/tickets?${new URLSearchParams(Object.entries({ q: f.q, status: f.status }).filter(([, v]) => v) as [string, string][])}`;

  return (
    <>
      <PageTitle
        title="Tickets"
        actions={<a href={exportHref} className={buttonClass("outline")} download>Export to CSV</a>}
      >
        Every ticket order. At the door, search the name or reference and check the order in.
      </PageTitle>

      <SearchBar q={f.q} status={f.status} statuses={TICKET_FILTERS} placeholder="Search by name, email or reference" />

      <Table head={["Name", "Reference", "Admits", "Amount", "Ordered", "Status", "Door"]} empty={!rows.length}>
        {rows.map((t) => (
          <tr key={t.reference} className="hover:bg-parchment-soft">
            <td className={cell}>
              <Link href={`/admin/tickets/${t.reference}`} className="font-semibold text-teal underline-offset-4 hover:underline">{t.name}</Link>
              <span className="block text-sm break-all text-ink-muted">{t.email}</span>
            </td>
            <td className={`${cell} whitespace-nowrap`}>{t.reference}</td>
            <td className={cell}>{t.quantity}</td>
            <td className={`${cell} whitespace-nowrap`}>{money(t.amount, t.currency)}</td>
            <td className={`${cell} whitespace-nowrap`}>{fmtDate(t.created_at)}</td>
            <td className={cell}><Badge tone={t.status}>{statusLabel(TICKET_STATUSES, t.status)}</Badge></td>
            <td className={cell}>
              {t.checked_in_at ? (
                <Badge tone="checked">Checked in</Badge>
              ) : t.status === "cancelled" ? (
                <span className="text-sm text-ink-muted">Cancelled</span>
              ) : (
                <form action={checkIn}>
                  <input type="hidden" name="reference" value={t.reference} />
                  <button className={buttonClass("outline", "min-h-9 px-4 text-sm")}>Check in</button>
                </form>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={page} total={total} params={{ q: f.q, status: f.status }} />
    </>
  );
}
