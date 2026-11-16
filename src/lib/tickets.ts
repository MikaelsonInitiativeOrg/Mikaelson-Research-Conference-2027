import type { Ticket } from "@/lib/content";

/** "₦25,000" for a priced ticket, or the words to show until the price is set. */
export function priceLabel(ticket: Ticket, quantity = 1) {
  if (ticket.price === null) return "Price to be announced";
  return new Intl.NumberFormat("en", { style: "currency", currency: ticket.currency, maximumFractionDigits: 0 }).format(ticket.price * quantity);
}

export const TICKET_REFERENCE = /^MIRC27-T-[A-F0-9]{8}$/;
