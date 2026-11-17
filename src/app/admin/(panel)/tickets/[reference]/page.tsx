import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelTicket, checkIn, restoreTicket, undoCheckIn } from "@/app/admin/actions";
import { Badge, Detail, fmtDate, money } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { TICKET_STATUSES, getTicket, statusLabel } from "@/lib/admin/data";
import { CAPACITIES, TICKETS } from "@/lib/content";

export const metadata: Metadata = { title: "Ticket" };

function Action({ action, reference, label, variant = "primary", note }: {
  action: (form: FormData) => Promise<void>; reference: string; label: string; variant?: "primary" | "highlight" | "outline"; note?: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="reference" value={reference} />
      <Button variant={variant} className="w-full">{label}</Button>
      {note && <p className="mt-2 text-sm text-ink-muted">{note}</p>}
    </form>
  );
}

export default async function TicketPage({ params }: PageProps<"/admin/tickets/[reference]">) {
  const { reference } = await params;
  const t = await getTicket(reference);
  if (!t) notFound();
  const cancelled = t.status === "cancelled";

  return (
    <>
      <Link href="/admin/tickets" className="text-[0.95rem] font-semibold text-lagoon underline underline-offset-4">All tickets</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <h1 className="font-display text-[2rem] leading-tight font-bold text-teal">{t.name}</h1>
        <div className="flex gap-2">
          <Badge tone={t.status}>{statusLabel(TICKET_STATUSES, t.status)}</Badge>
          {t.checked_in_at && <Badge tone="checked">Checked in</Badge>}
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Detail
          rows={[
            ["Reference", t.reference],
            ["Ticket", TICKETS.find((x) => x.id === t.ticket)?.title ?? t.ticket],
            ["Admits", String(t.quantity)],
            ["Email", <a key="e" href={`mailto:${t.email}?subject=${encodeURIComponent(`Your ticket ${t.reference}`)}`} className="text-lagoon underline underline-offset-4">{t.email}</a>],
            ["Attending as", CAPACITIES.find((c) => c.id === t.capacity)?.label ?? (t.capacity || "Not given")],
            ["Amount", money(t.amount, t.currency)],
            ["Ordered", fmtDate(t.created_at)],
            ...(t.paid_at ? [["Paid", fmtDate(t.paid_at)] as [string, string]] : []),
            ...(t.checked_in_at ? [["Checked in", fmtDate(t.checked_in_at)] as [string, string]] : []),
            ...(t.cancelled_at ? [["Cancelled", fmtDate(t.cancelled_at)] as [string, string]] : []),
          ]}
        />

        <aside className="grid gap-4 self-start rounded-2xl border border-teal/15 bg-paper p-5">
          <h2 className="font-display text-[1.375rem] font-bold text-teal">At the door</h2>
          {cancelled ? (
            <p className="text-[0.95rem] text-ink-muted">This ticket is cancelled, so it cannot be checked in.</p>
          ) : t.checked_in_at ? (
            <Action action={undoCheckIn} reference={t.reference} label="Undo check-in" variant="outline" />
          ) : (
            <Action
              action={checkIn} reference={t.reference} label={`Check in ${t.quantity === 1 ? "1 person" : `${t.quantity} people`}`} variant="highlight"
              note={t.status === "pending" ? "Payment has not been confirmed for this order." : undefined}
            />
          )}

          <h2 className="mt-2 border-t border-teal/10 pt-4 font-display text-[1.375rem] font-bold text-teal">Order</h2>
          {cancelled ? (
            <Action action={restoreTicket} reference={t.reference} label="Restore ticket" variant="outline" />
          ) : (
            <Action
              action={cancelTicket} reference={t.reference} label="Cancel ticket" variant="outline"
              note={t.status === "paid" ? "Cancelling does not refund the payment. Refund it in Paystack." : "The buyer is not emailed. Write to them if they should know."}
            />
          )}
        </aside>
      </div>
    </>
  );
}
