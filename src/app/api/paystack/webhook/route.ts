import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { origin } from "@/lib/origin";
import { confirmTicketPayment } from "@/lib/ticket-paid";
import { TICKET_REFERENCE } from "@/lib/tickets";

/**
 * Paystack calls this when a payment succeeds, even if the buyer closes the tab before returning
 * to the site. Set it as the webhook URL in the Paystack dashboard: <site>/api/paystack/webhook.
 * Only requests signed with the account's secret key are accepted.
 */
export async function POST(request: Request) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return new Response(null, { status: 503 });

  const raw = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const expected = createHmac("sha512", key).update(raw).digest("hex");
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return new Response(null, { status: 401 });
  }

  const event = JSON.parse(raw) as { event?: string; data?: { reference?: string; status?: string } };
  const reference = event.data?.reference ?? "";
  if (event.event === "charge.success" && event.data?.status === "success" && TICKET_REFERENCE.test(reference)) {
    const base = await origin();
    after(() => confirmTicketPayment(reference, base).catch((error) => console.error("Confirming a paid ticket failed:", error)));
  }
  return new Response(null, { status: 200 });
}
