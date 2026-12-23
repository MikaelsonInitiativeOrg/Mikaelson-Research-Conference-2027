import type { Metadata } from "next";
import { after } from "next/server";
import { PageIntro } from "@/components/sections";
import { TicketStub } from "@/components/ticket-stub";
import { ButtonLink } from "@/components/ui/button";
import { getCheckout } from "@/lib/bachs";
import { CONFERENCE, STUDENT_PROOF_DAYS } from "@/lib/content";
import { origin } from "@/lib/origin";
import { proofUrl } from "@/lib/student-proof";
import { confirmTicketPayment } from "@/lib/ticket-paid";
import { TICKET_REFERENCE } from "@/lib/tickets";

export const metadata: Metadata = { title: "Your ticket", robots: { index: false } };

type Paid = { amount: number; currency: string; name?: string; quantity?: number; ticket?: string; ticketTitle?: string };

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
      ticket: typeof meta.ticket === "string" ? meta.ticket : undefined,
      ticketTitle: typeof meta.ticketTitle === "string" ? meta.ticketTitle : undefined,
    };
  } catch {
    return "unavailable";
  }
}

/** Asks Bachs whether a dollar checkout was paid, and which order it was for. */
async function verifyBachs(checkoutId: string): Promise<{ reference: string | null; outcome: Paid | "unpaid" | "unavailable" }> {
  const state = await getCheckout(checkoutId);
  if (state === "unavailable") return { reference: null, outcome: "unavailable" };
  if (!state.paid) return { reference: state.reference, outcome: "unpaid" };
  const meta = state.metadata;
  return {
    reference: state.reference,
    outcome: {
      amount: state.amount,
      currency: state.currency,
      name: typeof meta.name === "string" ? meta.name : undefined,
      quantity: Number(meta.quantity) || 1,
      ticket: typeof meta.ticket === "string" ? meta.ticket : undefined,
      ticketTitle: typeof meta.ticketTitle === "string" ? meta.ticketTitle : undefined,
    },
  };
}

export default async function TicketConfirmedPage({ searchParams }: PageProps<"/tickets/confirmed">) {
  const params = await searchParams;
  // Paystack sends the buyer back with ?reference=, Bachs with ?checkout_id=.
  const checkoutId = typeof params.checkout_id === "string" ? params.checkout_id : null;
  const bachs = checkoutId ? await verifyBachs(checkoutId) : null;
  const reference = bachs ? bachs.reference : params.reference;
  const valid = typeof reference === "string" && TICKET_REFERENCE.test(reference);
  const outcome = !valid ? (bachs?.outcome === "unavailable" ? "unavailable" : "unpaid") : bachs ? bachs.outcome : await verify(reference);
  const paid = typeof outcome === "object" ? outcome : null;
  // Paystack or Bachs has confirmed it, so record the payment and send the ticket (once, whichever of this page and the webhook gets there first).
  const base = await origin();
  if (paid && valid) after(() => confirmTicketPayment(reference, base).catch((error) => console.error("Confirming a paid ticket failed:", error)));
  const studentIdUrl = paid && valid && paid.ticket === "student" ? await proofUrl(reference, base) : null;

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
            <>
              <TicketStub
                price={new Intl.NumberFormat("en", { style: "currency", currency: paid.currency, maximumFractionDigits: 0, currencyDisplay: "narrowSymbol" }).format(paid.amount) + " paid"}
                holder={paid.name}
                reference={reference}
                quantity={paid.quantity}
                ticketTitle={paid.ticketTitle}
              />
              {studentIdUrl && (
                <div className="mt-8 rounded-[1.75rem] bg-paper p-6">
                  <h2 className="font-display text-[1.5rem] leading-tight font-bold text-teal">One more step: your student ID</h2>
                  <p className="mt-2 text-base leading-relaxed text-ink-muted">
                    Student tickets are for students. Upload a photo or PDF of your student ID within {STUDENT_PROOF_DAYS} days. The link is also in
                    your confirmation email.
                  </p>
                  <ButtonLink href={studentIdUrl} variant="highlight" className="mt-5">
                    Upload your student ID
                  </ButtonLink>
                </div>
              )}
            </>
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
