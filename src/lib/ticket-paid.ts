import { sendAll, ticketPaidEmails } from "@/lib/email";
import { markTicketPaid } from "@/lib/store";

const money = (amount: number | null, currency: string) =>
  amount === null ? "" : new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

/**
 * Records a payment Paystack has confirmed and emails the buyer and the Institute.
 * Safe to call more than once for the same reference: only the first call sends anything.
 */
export async function confirmTicketPayment(reference: string) {
  const order = await markTicketPaid(reference);
  if (!order) return;
  await sendAll(ticketPaidEmails({ ...order, amountLabel: money(order.amount, order.currency) }));
}
