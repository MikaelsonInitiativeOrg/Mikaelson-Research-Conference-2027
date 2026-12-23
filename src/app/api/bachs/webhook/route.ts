import { origin } from "@/lib/origin";
import { verifyWebhook } from "@/lib/bachs";
import { confirmTicketPayment } from "@/lib/ticket-paid";
import { TICKET_REFERENCE } from "@/lib/tickets";

/**
 * Bachs calls this when a dollar ticket is paid, even if the buyer closes the tab before coming
 * back. In the Bachs Developer Portal, add <site>/api/bachs/webhook as a webhook destination
 * subscribed to collection.succeeded, and put its signing secret in BACHS_WEBHOOK_SECRET.
 * Only signed deliveries are accepted. Bachs may deliver an event more than once; a ticket is
 * only marked paid, and emailed, the first time.
 */
export async function POST(request: Request) {
  const secret = process.env.BACHS_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const raw = await request.text();
  if (!verifyWebhook(raw, request.headers.get("x-bachs-signature-v2") ?? "", secret)) {
    return new Response(null, { status: 400 });
  }

  let event: { type?: string; data?: { reference?: string | null; status?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }

  const reference = event.data?.reference ?? "";
  const status = String(event.data?.status ?? "").toUpperCase();
  if (event.type === "collection.succeeded" && ["SUCCEEDED", "ACCEPTED", "OVERPAID"].includes(status) && TICKET_REFERENCE.test(reference)) {
    // Done before answering, so a failure returns 500 and Bachs tries again.
    try {
      await confirmTicketPayment(reference, await origin());
    } catch (error) {
      console.error("Confirming a paid ticket failed:", error);
      return new Response(null, { status: 500 });
    }
  }
  return new Response(null, { status: 200 });
}
