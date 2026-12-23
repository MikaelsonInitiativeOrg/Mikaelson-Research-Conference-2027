import { EARLY_BIRD, GROUP_DISCOUNT, type PayCurrency, type Ticket } from "@/lib/content";

export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0, currencyDisplay: "narrowSymbol" }).format(amount);

/** One ticket's full price in the currency the buyer pays in, or null until it is announced. */
export const unitPrice = (ticket: Ticket, currency: PayCurrency = "NGN") => (currency === "USD" ? ticket.usd : ticket.price);

/** "₦25,000" for a priced ticket, or the words to show until the price is set. */
export function priceLabel(ticket: Ticket, quantity = 1, currency: PayCurrency = "NGN") {
  const unit = unitPrice(ticket, currency);
  if (unit === null) return "Price to be announced";
  return money(unit * quantity, currency);
}

export const TICKET_REFERENCE = /^MIRC27-T-[A-F0-9]{8}$/;

export type Discount = { kind: "early-bird" | "group"; percent: number; label: string };

export type Quote = {
  currency: PayCurrency;
  unit: number; // full price of one ticket
  list: number; // full price of the order
  total: number; // what is charged
  discount: Discount | null;
};

export const earlyBirdOpen = (now = new Date()) => now.getTime() <= new Date(EARLY_BIRD.until).getTime();

/**
 * What an order costs. The server charges exactly this, and the form shows the same sum. Only the
 * largest discount that applies is given: early bird (every tier, until the end date) or group
 * (10 or more of a group tier in one order). Totals are rounded to whole naira or whole dollars.
 */
export function quote(ticket: Ticket, quantity: number, currency: PayCurrency = "NGN", now = new Date()): Quote | null {
  const unit = unitPrice(ticket, currency);
  if (unit === null) return null;
  const list = unit * quantity;

  const options: Discount[] = [];
  if (earlyBirdOpen(now)) options.push({ kind: "early-bird", percent: EARLY_BIRD.percent, label: `Early bird, ${EARLY_BIRD.percent}% off` });
  if (ticket.group && quantity >= GROUP_DISCOUNT.minQuantity) {
    options.push({ kind: "group", percent: GROUP_DISCOUNT.percent, label: `Group of ${GROUP_DISCOUNT.minQuantity}+, ${GROUP_DISCOUNT.percent}% off` });
  }
  const discount = options.sort((a, b) => b.percent - a.percent)[0] ?? null;

  const total = discount ? Math.round(list * (1 - discount.percent / 100)) : list;
  return { currency, unit, list, total, discount };
}
