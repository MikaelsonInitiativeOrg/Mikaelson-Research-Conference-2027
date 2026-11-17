import type { Metadata } from "next";
import { after } from "next/server";
import { PageIntro } from "@/components/sections";
import { TicketStub } from "@/components/ticket-stub";
import { ButtonLink } from "@/components/ui/button";
import { CONFERENCE } from "@/lib/content";
import { confirmTicketPayment } from "@/lib/ticket-paid";
import { TICKET_REFERENCE } from "@/lib/tickets";

export const metadata: Metadata = { title: "Your ticket", robots: { index: false } };

type Paid = { amount: number; currency: string; name?: string; quantity?: number; ticketTitle?: string };

/** Asks Paystack whether the payment behind this reference cleared. The browser's word is never taken for it. */
async function verify(reference: string): Promise<Paid | "unpaid" | "unavailable"> {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return "unavailable";
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    if (response.status >= 500 || !result) return "unavailable";
    if (result.data?.status !== "success") return "unpaid";
    const meta = result.data.metadata ?? {};
    return {
      amount: result.data.amount / 100,
      currency: result.data.currency,
      name: typeof meta.name === "string" ? meta.name : undefined,
      quantity: Number(meta.quantity) || 1,
      ticketTitle: typeof meta.ticketTitle === "string" ? meta.ticketTitle : undefined,
    };
  } catch {
    return "unavailable";
  }
}

export default async function TicketConfirmedPage({ searchParams }: PageProps<"/tickets/confirmed">) {
  const { reference } = await searchParams;
  const valid = typeof reference === "string" && TICKET_REFERENCE.test(reference);
  const outcome = valid ? await verify(reference) : "unpaid";
  const paid = typeof outcome === "object" ? outcome : null;
  // Paystack has confirmed it, so record the payment and send the ticket (once, whichever of this page and the webhook gets there first).
  if (paid && valid) after(() => confirmTicketPayment(reference).catch((error) => console.error("Confirming a paid ticket failed:", error)));

  return (
    <>
      <PageIntro title={paid ? "You are coming" : outcome === "unavailable" ? "We could not check your payment" : "No payment found"}>
        <p>
          {paid
            ? "Your payment cleared and your ticket is confirmed. Keep the reference below."
            : outcome === "unavailable"
              ? `Your payment may still have gone through. Email ${CONFERENCE.email} with your reference and we will confirm it by hand.`
              : "This reference has no completed payment, so nothing was charged for it. You can try again."}
        </p>
      </PageIntro>

      <section className="bg-parchment py-12 md:py-20">
        <div className="mx-auto max-w-md px-4">
          {paid && valid ? (
            <TicketStub
              price={new Intl.NumberFormat("en", { style: "currency", currency: paid.currency, maximumFractionDigits: 0 }).format(paid.amount) + " paid"}
              holder={paid.name}
              reference={reference}
              quantity={paid.quantity}
              ticketTitle={paid.ticketTitle}
            />
          ) : (
            <>
              {valid && <p className="text-[1.0625rem] text-ink-muted">Reference: <span className="font-semibold text-teal">{reference}</span></p>}
              <ButtonLink href="/tickets" variant="highlight" className="mt-6">
                Back to tickets
              </ButtonLink>
            </>
          )}
        </div>
      </section>
    </>
  );
}
