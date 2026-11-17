import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cancelTicket, checkIn, restoreTicket, undoCheckIn } from "@/app/admin/actions";
import { CheckIcon, MailIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, Panel, Properties, Status, fmtDate, money } from "@/components/admin/ui";
import { TICKET_STATUSES, getTicket, statusLabel } from "@/lib/admin/data";
import { CAPACITIES, TICKETS } from "@/lib/content";

export const metadata: Metadata = { title: "Ticket" };

function Action({ action, reference, label, variant, className = "" }: {
  action: (form: FormData) => Promise<void>; reference: string; label: React.ReactNode; variant: "primary" | "secondary" | "danger"; className?: string;
}) {
  return (
    <form action={action} className={className}>
      <input type="hidden" name="reference" value={reference} />
      <button className={btn(variant, "w-full")}>{label}</button>
    </form>
  );
}

export default async function TicketPage({ params }: PageProps<"/admin/tickets/[reference]">) {
  const { reference } = await params;
  const t = await getTicket(reference);
  if (!t) notFound();
  const cancelled = t.status === "cancelled";
  const people = t.quantity === 1 ? "1 person" : `${t.quantity} people`;
  const mailto = `mailto:${t.email}?subject=${encodeURIComponent(`Your ticket ${t.reference}`)}`;

  return (
    <>
      <PageBar
        crumbs={[{ label: "Tickets", href: "/admin/tickets" }, { label: t.reference }]}
        actions={<a href={mailto} className={btn("secondary")}><MailIcon /> Email buyer</a>}
      />
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Status tone={t.status}>{statusLabel(TICKET_STATUSES, t.status)}</Status>
            {t.checked_in_at && <Status tone="checked">Checked in</Status>}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-[-0.015em] text-ws-text">{t.name}</h1>
          <p className="mt-1 text-sm text-ws-muted">{TICKETS.find((x) => x.id === t.ticket)?.title ?? t.ticket}, admits {people}</p>

          <Panel title="Details" className="mt-6">
            <div className="p-4">
              <Properties
                rows={[
                  ["Reference", <span key="r" className="tabular-nums">{t.reference}</span>],
                  ["Email", <a key="e" href={mailto} className="text-ws-accent hover:underline hover:underline-offset-2">{t.email}</a>],
                  ["Attending as", CAPACITIES.find((c) => c.id === t.capacity)?.label ?? (t.capacity || "Not given")],
                  ["Admits", people],
                  ["Amount", money(t.amount, t.currency)],
                  ["Ordered", fmtDate(t.created_at)],
                  ...(t.paid_at ? [["Paid", fmtDate(t.paid_at)] as [string, string]] : []),
                  ...(t.checked_in_at ? [["Checked in", fmtDate(t.checked_in_at)] as [string, string]] : []),
                  ...(t.cancelled_at ? [["Cancelled", fmtDate(t.cancelled_at)] as [string, string]] : []),
                ]}
              />
            </div>
          </Panel>
        </div>

        <aside className="grid content-start gap-4">
          <Panel title="At the door">
            <div className="p-4">
              {cancelled ? (
                <p className="text-sm text-ws-muted">Cancelled tickets cannot be checked in.</p>
              ) : t.checked_in_at ? (
                <>
                  <p className="flex items-center gap-1.5 text-sm font-medium text-ws-accent"><CheckIcon className="size-4" /> Checked in</p>
                  <Action action={undoCheckIn} reference={t.reference} label="Undo check-in" variant="secondary" className="mt-3" />
                </>
              ) : (
                <>
                  <Action action={checkIn} reference={t.reference} label={`Check in ${people}`} variant="primary" />
                  {t.status === "pending" && <p className="mt-2.5 text-xs text-[#b54708]">Payment has not been confirmed for this order.</p>}
                </>
              )}
            </div>
          </Panel>

          <Panel title="Order">
            <div className="p-4">
              {cancelled ? (
                <Action action={restoreTicket} reference={t.reference} label="Restore ticket" variant="secondary" />
              ) : (
                <>
                  <Action action={cancelTicket} reference={t.reference} label="Cancel ticket" variant="danger" />
                  <p className="mt-2.5 text-xs leading-relaxed text-ws-muted">
                    {t.status === "paid" ? "Cancelling does not refund the payment. Refund it in Paystack." : "The buyer is not emailed. You can restore the ticket later."}
                  </p>
                </>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
