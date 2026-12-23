"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TicketStub } from "@/components/ticket-stub";
import { Button, buttonClass } from "@/components/ui/button";
import { CAPACITIES, EARLY_BIRD, GROUP_DISCOUNT, MAX_TICKETS_PER_ORDER, STUDENT_PROOF_DAYS, TICKETS, type PayCurrency } from "@/lib/content";
import { earlyBirdOpen, money, priceLabel, quote } from "@/lib/tickets";
import { Select } from "@/components/ui/select";

type Errors = Record<string, string>;
type Reserved = { reference: string; name: string; quantity: number; ticketId: string };

const control =
  "mt-2 min-h-12 w-full min-w-0 rounded-2xl border border-teal/25 bg-paper px-4 text-base text-ink placeholder:text-ink-muted/60 aria-[invalid]:border-[#a3261b]";
const labelClass = "block text-[0.95rem] font-semibold text-teal";
const errorClass = "mt-1.5 text-[0.95rem] text-[#a3261b]";

const CURRENCY_CHOICES: { id: PayCurrency; label: string; hint: string }[] = [
  { id: "NGN", label: "Naira (₦)", hint: "Paying from Nigeria" },
  { id: "USD", label: "US dollars ($)", hint: "Paying from anywhere else" },
];

/** usd: whether Bachs is set up, so buyers outside Nigeria can pay in dollars. */
export function TicketForm({ usd = false }: { usd?: boolean }) {
  const [ticketId, setTicketId] = useState(TICKETS[0].id);
  const [currency, setCurrency] = useState<PayCurrency>("NGN");
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reserved, setReserved] = useState<Reserved | null>(null);

  const ticket = TICKETS.find((t) => t.id === ticketId) ?? TICKETS[0];
  const priced = ticket.price !== null;
  const price = quote(ticket, quantity, currency);
  const totalLabel = price ? money(price.total, currency) : priceLabel(ticket, quantity, currency);
  const earlyBird = earlyBirdOpen();

  const invalid = (name: string) => ({
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    const found: Errors = {};
    if (!data.name?.trim()) found.name = "Enter the name to put on the ticket.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email?.trim() ?? "")) found.email = "Enter an email address we can send the ticket to, like name@example.com.";
    setErrors(found);
    setFormError("");
    const first = Object.keys(found)[0];
    if (first) {
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, ticket: ticket.id, quantity, currency }),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && typeof result?.checkout === "string") {
        window.location.assign(result.checkout); // on to Paystack or Bachs; the button stays busy until the page leaves
        return;
      }
      if (response.ok && result?.reserved) {
        setReserved({ reference: result.reference, name: data.name.trim(), quantity, ticketId: ticket.id });
      } else {
        if (result?.errors) setErrors(result.errors);
        setFormError(result?.message ?? "That did not go through. Try again in a moment.");
      }
    } catch {
      setFormError("You seem to be offline. Nothing was sent or charged. Check your connection and try again.");
    }
    setBusy(false);
  };

  if (reserved) {
    return (
      <div ref={(el) => el?.focus()} tabIndex={-1} className="mx-auto max-w-md outline-none">
        <h2 className="font-display text-[2.25rem] leading-tight font-bold text-teal">Ticket reserved</h2>
        <p className="mt-3 mb-7 text-[1.0625rem] leading-relaxed text-ink-muted">
          Keep this reference; a copy is on its way to your email. Nothing has been charged. We will email you when the price is announced, so you can
          pay and confirm your place.
        </p>
        <TicketStub price={priceLabel(ticket, reserved.quantity)} holder={reserved.name} reference={reserved.reference} quantity={reserved.quantity} ticketTitle={ticket.title} />
        <Link href="/" className={buttonClass("outline", "mt-8")}>
          Back to the conference
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-14">
      <div className="lg:sticky lg:top-28">
        <TicketStub price={totalLabel} quantity={quantity} ticketTitle={`${ticket.title} ticket`} />

        {price && (
          <dl className="mt-5 grid gap-2 rounded-2xl bg-paper px-5 py-4 text-base">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{ticket.title} x {quantity}</dt>
              <dd className="tabular-nums">{money(price.list, currency)}</dd>
            </div>
            {price.discount && (
              <div className="flex justify-between gap-4 text-teal">
                <dt>{price.discount.label}</dt>
                <dd className="tabular-nums">-{money(price.list - price.total, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-teal/15 pt-2 font-semibold text-teal">
              <dt>To pay</dt>
              <dd className="tabular-nums">{money(price.total, currency)}</dd>
            </div>
          </dl>
        )}

        <div className="mt-5">
          <p className="text-[0.95rem] font-semibold text-teal">{ticket.title} includes</p>
          <ul className="mt-2 grid gap-1.5 text-base text-ink-muted">
            {ticket.perks.map((perk) => (
              <li key={perk} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-turquoise" />
                {perk}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 text-base leading-relaxed text-ink-muted">
          {priced
            ? currency === "USD"
              ? "You pay on Bachs, by international card, mobile money (Ghana, Kenya, Uganda, Rwanda, Francophone Africa and more) or crypto. Your ticket is confirmed the moment the payment clears."
              : "You pay on Paystack, by card, bank transfer or USSD. Your ticket is confirmed the moment the payment clears."
            : "The price has not been announced. Reserve a ticket now and nothing is charged; we email you when it is time to pay."}
          {ticket.proof === "student" && ` After paying, you will be asked to upload your student ID within ${STUDENT_PROOF_DAYS} days.`}
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="grid gap-6 rounded-[2rem] bg-paper p-6 sm:p-10">
        <h2 className="font-display text-[1.625rem] leading-tight font-bold text-teal">{priced ? "Buy your ticket" : "Reserve your ticket"}</h2>

        {earlyBird && priced && (
          <p className="-mt-2 rounded-2xl bg-yellow/40 px-4 py-3 text-base text-teal">
            <strong>Early bird:</strong> {EARLY_BIRD.percent}% off every ticket bought by {EARLY_BIRD.untilLabel}.
          </p>
        )}

        {priced && usd && (
          <div role="radiogroup" aria-labelledby="currency-label">
            <p id="currency-label" className={labelClass}>Pay in</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {CURRENCY_CHOICES.map((c) => (
                <label
                  key={c.id}
                  className="flex cursor-pointer flex-col rounded-2xl border border-teal/25 px-4 py-3 text-teal transition-colors duration-150 hover:border-teal has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-parchment has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lagoon"
                >
                  <input type="radio" name="currencyChoice" value={c.id} checked={c.id === currency} onChange={() => setCurrency(c.id)} className="sr-only" />
                  <span className="text-[0.95rem] font-semibold">{c.label}</span>
                  <span className="text-sm opacity-75">{c.hint}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {TICKETS.length > 1 && (
          <div role="radiogroup" aria-labelledby="ticket-label">
            <p id="ticket-label" className={labelClass}>Choose your ticket</p>
            <div className="mt-3 grid gap-2.5">
              {TICKETS.map((t) => (
                <label
                  key={t.id}
                  className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-teal/25 px-4 py-3 text-teal transition-colors duration-150 hover:border-teal has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-parchment has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lagoon"
                >
                  <input type="radio" name="ticketChoice" value={t.id} checked={t.id === ticketId} onChange={() => setTicketId(t.id)} className="sr-only" />
                  <span>
                    <span className="block text-[0.95rem] font-semibold">{t.title}</span>
                    <span className="block text-sm opacity-75">{t.body}</span>
                  </span>
                  <TierPrice ticket={t} currency={currency} />
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="name" className={labelClass}>Name on the ticket</label>
          <input id="name" name="name" autoComplete="name" className={control} {...invalid("name")} />
          {errors.name && <p id="name-error" className={errorClass}>{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="email" className={labelClass}>Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" className={control} {...invalid("email")} />
          {errors.email && <p id="email-error" className={errorClass}>{errors.email}</p>}
        </div>

        <div className="grid gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <label htmlFor="capacity" className={labelClass}>
              Attending as<span className="ml-2 font-normal text-ink-muted">Optional</span>
            </label>
            <Select id="capacity" name="capacity" defaultValue="" {...invalid("capacity")}>
              <option value="">Prefer not to say</option>
              {CAPACITIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </Select>
            {errors.capacity && <p id="capacity-error" className={errorClass}>{errors.capacity}</p>}
          </div>
          <div>
            <label htmlFor="quantity" className={labelClass}>Tickets</label>
            <Select
              id="quantity"
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
              {...invalid("quantity")}
              aria-describedby={[errors.quantity && "quantity-error", ticket.group && "group-hint"].filter(Boolean).join(" ") || undefined}
            >
              {Array.from({ length: MAX_TICKETS_PER_ORDER }, (_, n) => (
                <option key={n + 1} value={n + 1}>{n + 1}</option>
              ))}
            </Select>
            {errors.quantity && <p id="quantity-error" className={errorClass}>{errors.quantity}</p>}
          </div>
          {ticket.group && (
            <p id="group-hint" className="-mt-3 text-[0.95rem] text-ink-muted sm:col-span-2">
              Buying for a department or research group? {GROUP_DISCOUNT.minQuantity} or more {ticket.title} tickets in one order are{" "}
              {GROUP_DISCOUNT.percent}% off{earlyBird ? " once the early-bird offer ends (the larger discount always applies)" : ""}.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
          <Button type="submit" variant="highlight" disabled={busy} className="min-h-13 px-8 text-base">
            {priced ? (busy ? `Opening ${currency === "USD" ? "Bachs" : "Paystack"}` : `Pay ${totalLabel}`) : busy ? "Reserving ticket" : "Reserve ticket"}
          </Button>
          <p role="alert" className="min-w-0 flex-1 basis-64 text-base text-[#a3261b]">
            {formError}
          </p>
        </div>
      </form>
    </div>
  );
}

/** A tier's price for one ticket, with the full price struck through while the early bird runs. */
function TierPrice({ ticket, currency }: { ticket: (typeof TICKETS)[number]; currency: PayCurrency }) {
  const one = quote(ticket, 1, currency);
  if (!one) return <span className="shrink-0 text-[0.95rem] font-semibold">{priceLabel(ticket, 1, currency)}</span>;
  return (
    <span className="shrink-0 text-right">
      {one.discount && (
        <s className="block text-sm opacity-60">
          <span className="sr-only">Full price </span>
          {money(one.list, currency)}
        </s>
      )}
      <span className="block text-[0.95rem] font-semibold tabular-nums">{money(one.total, currency)}</span>
    </span>
  );
}
