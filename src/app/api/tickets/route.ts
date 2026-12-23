import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { createCheckout, bachsEnabled } from "@/lib/bachs";
import { CAPACITIES, CONFERENCE, MAX_TICKETS_PER_ORDER, PAY_CURRENCIES, TICKETS, type PayCurrency } from "@/lib/content";
import { sendAll, ticketReservedEmails } from "@/lib/email";
import { canStore, isEmail, saveTicket } from "@/lib/store";
import { money, priceLabel, quote } from "@/lib/tickets";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * Takes a ticket order. While the ticket has no price it is saved as a reservation and nothing is
 * charged. Once a price is set in content.ts, a naira order opens a Paystack transaction
 * (PAYSTACK_SECRET_KEY) and a dollar order opens a Bachs checkout (BACHS_API_KEY); either way the
 * checkout address to send the buyer to comes back. The amount is
 * always worked out here (lib/tickets quote), with any early-bird or group discount.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ message: "The form could not be read. Reload the page and try again." }, { status: 400 });
  }

  const entry = {
    name: text(body.name, 120),
    email: text(body.email, 200),
    capacity: text(body.capacity, 40),
    ticket: text(body.ticket, 40),
    quantity: Number.parseInt(String(body.quantity), 10),
    currency: (PAY_CURRENCIES.includes(body.currency) ? body.currency : "NGN") as PayCurrency,
  };
  const ticket = TICKETS.find((t) => t.id === entry.ticket);

  const errors: Record<string, string> = {};
  if (!entry.name) errors.name = "Enter the name to put on the ticket.";
  if (!isEmail(entry.email)) errors.email = "Enter an email address we can send the ticket to, like name@example.com.";
  if (entry.capacity && !CAPACITIES.some((c) => c.id === entry.capacity)) errors.capacity = "Choose who you are attending as from the list.";
  if (!ticket) errors.ticket = "Choose a ticket.";
  if (!(entry.quantity >= 1 && entry.quantity <= MAX_TICKETS_PER_ORDER)) errors.quantity = `Choose between 1 and ${MAX_TICKETS_PER_ORDER} tickets.`;
  if (!ticket || Object.keys(errors).length) {
    return Response.json({ message: "Check the highlighted fields and try again.", errors }, { status: 422 });
  }

  const reference = `MIRC27-T-${randomBytes(4).toString("hex").toUpperCase()}`;
  const price = quote(ticket, entry.quantity, entry.currency);
  const byEmail = `Email ${CONFERENCE.email} and we will hold your place by hand.`;

  const order = {
    reference,
    name: entry.name,
    email: entry.email,
    capacity: entry.capacity,
    ticket: ticket.id,
    quantity: entry.quantity,
    amount: price ? price.total : null,
    list_amount: price ? price.list : null,
    discount: price?.discount?.kind ?? "",
    currency: price ? price.currency : ticket.currency,
  };

  if (!canStore()) return Response.json({ message: `Online tickets are not switched on yet. ${byEmail}` }, { status: 503 });

  if (!price) {
    try {
      await saveTicket({ ...order, status: "reserved" });
    } catch (error) {
      console.error("Saving a ticket reservation failed:", error);
      return Response.json({ message: `Your ticket was not reserved because of a fault on our side. Try again in a moment. ${byEmail}` }, { status: 500 });
    }
    after(() => sendAll(ticketReservedEmails({ ...order, amountLabel: priceLabel(ticket, entry.quantity) })));
    return Response.json({ reference, reserved: true });
  }

  if (price.currency === "USD") {
    if (!bachsEnabled()) return Response.json({ message: `Paying in US dollars is not switched on yet. Pay in naira, or ${byEmail[0].toLowerCase()}${byEmail.slice(1)}` }, { status: 503 });
    try {
      await saveTicket({ ...order, status: "pending" });
    } catch (error) {
      console.error("Saving a ticket order failed:", error);
      return Response.json({ message: "Payment could not be started, so nothing was charged. Try again in a moment." }, { status: 500 });
    }
    const site = new URL(request.url).origin;
    try {
      const { checkoutUrl } = await createCheckout({
        reference,
        amount: price.total,
        currency: "USD",
        email: entry.email,
        name: entry.name,
        successUrl: `${site}/tickets/confirmed`, // Bachs adds ?checkout_id=
        cancelUrl: `${site}/tickets`,
        metadata: {
          ticket: ticket.id,
          ticketTitle: `${ticket.title} ticket`,
          name: entry.name,
          capacity: entry.capacity,
          quantity: String(entry.quantity),
          discount: price.discount ? `${price.discount.label} (full price ${money(price.list, "USD")})` : "",
        },
      });
      return Response.json({ reference, checkout: checkoutUrl });
    } catch (error) {
      console.error(error);
      return Response.json({ message: `Payment could not be started, so nothing was charged. Try again in a moment. ${byEmail}` }, { status: 502 });
    }
  }

  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return Response.json({ message: `Online payment is not switched on yet. ${byEmail}` }, { status: 503 });

  // The order is recorded before payment, so a paid reference always has a buyer to match.
  try {
    await saveTicket({ ...order, status: "pending" });
  } catch (error) {
    console.error("Saving a ticket order failed:", error);
    return Response.json({ message: "Payment could not be started, so nothing was charged. Try again in a moment." }, { status: 500 });
  }

  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: entry.email,
        amount: Math.round(price.total * 100), // Paystack takes the smallest unit (kobo, pesewas, cents)
        currency: price.currency,
        reference,
        callback_url: `${new URL(request.url).origin}/tickets/confirmed`,
        metadata: {
          name: entry.name,
          capacity: entry.capacity,
          ticket: ticket.id,
          ticketTitle: `${ticket.title} ticket`,
          quantity: entry.quantity,
          discount: price.discount?.label ?? "",
          custom_fields: [
            { display_name: "Ticket", variable_name: "ticket", value: `${ticket.title} x${entry.quantity}` },
            { display_name: "Name on the ticket", variable_name: "name", value: entry.name },
            ...(price.discount ? [{ display_name: "Discount", variable_name: "discount", value: `${price.discount.label} (full price ${money(price.list, price.currency)})` }] : []),
          ],
        },
      }),
    });
    const result = await response.json().catch(() => null);
    const checkout = result?.data?.authorization_url;
    if (!response.ok || !result?.status || typeof checkout !== "string") {
      return Response.json({ message: `Payment could not be started, so nothing was charged. Try again in a moment. ${byEmail}` }, { status: 502 });
    }
    return Response.json({ reference, checkout });
  } catch {
    return Response.json({ message: "The payment service could not be reached, so nothing was charged. Try again in a moment." }, { status: 502 });
  }
}
