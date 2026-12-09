"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TicketStub } from "@/components/ticket-stub";
import { Button, buttonClass } from "@/components/ui/button";
import { CAPACITIES, MAX_TICKETS_PER_ORDER, TICKETS } from "@/lib/content";
import { priceLabel } from "@/lib/tickets";
import { Select } from "@/components/ui/select";

type Errors = Record<string, string>;
type Reserved = { reference: string; name: string; quantity: number; ticketId: string };

const control =
  "mt-2 min-h-12 w-full min-w-0 rounded-2xl border border-teal/25 bg-paper px-4 text-base text-ink placeholder:text-ink-muted/60 aria-[invalid]:border-[#a3261b]";
const labelClass = "block text-[0.95rem] font-semibold text-teal";
const errorClass = "mt-1.5 text-[0.95rem] text-[#a3261b]";

export function TicketForm() {
  const [ticketId, setTicketId] = useState(TICKETS[0].id);
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reserved, setReserved] = useState<Reserved | null>(null);

  const ticket = TICKETS.find((t) => t.id === ticketId) ?? TICKETS[0];
  const priced = ticket.price !== null;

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
        body: JSON.stringify({ ...data, ticket: ticket.id, quantity }),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && typeof result?.checkout === "string") {
        window.location.assign(result.checkout); // on to Paystack; the button stays busy until the page leaves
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
        <TicketStub price={priceLabel(ticket, quantity)} quantity={quantity} ticketTitle={ticket.title} />
        <p className="mt-5 text-base leading-relaxed text-ink-muted">
          {priced
            ? "You pay on Paystack, by card, bank transfer or USSD. Your ticket is confirmed the moment the payment clears."
            : "The price has not been announced. Reserve a ticket now and nothing is charged; we email you when it is time to pay."}
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="grid gap-6 rounded-[2rem] bg-paper p-6 sm:p-10">
        <h2 className="font-display text-[1.625rem] leading-tight font-bold text-teal">{priced ? "Buy your ticket" : "Reserve your ticket"}</h2>

        {TICKETS.length > 1 && (
          <div role="radiogroup" aria-labelledby="ticket-label">
            <p id="ticket-label" className={labelClass}>Ticket</p>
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
                  <span className="shrink-0 text-[0.95rem] font-semibold">{priceLabel(t)}</span>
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
            <Select id="quantity" value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} {...invalid("quantity")}>
              {Array.from({ length: MAX_TICKETS_PER_ORDER }, (_, n) => (
                <option key={n + 1} value={n + 1}>{n + 1}</option>
              ))}
            </Select>
            {errors.quantity && <p id="quantity-error" className={errorClass}>{errors.quantity}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
          <Button type="submit" variant="highlight" disabled={busy} className="min-h-13 px-8 text-base">
            {priced ? (busy ? "Opening Paystack" : `Pay ${priceLabel(ticket, quantity)}`) : busy ? "Reserving ticket" : "Reserve ticket"}
          </Button>
          <p role="alert" className="min-w-0 flex-1 basis-64 text-base text-[#a3261b]">
            {formError}
          </p>
        </div>
      </form>
    </div>
  );
}
