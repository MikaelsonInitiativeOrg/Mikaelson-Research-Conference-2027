import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Bachs takes the dollar tickets: buyers outside Nigeria pay by international card, mobile money
 * in nine African countries, or crypto. Paystack still takes naira.
 *
 * BACHS_API_KEY is a secret key from the Bachs Developer Portal. A sk_sandbox_ key talks to the
 * sandbox (test money), a sk_live_ key to the live account. BACHS_WEBHOOK_SECRET is the signing
 * secret of the webhook endpoint <site>/api/bachs/webhook, subscribed to collection.succeeded.
 */

const key = () => process.env.BACHS_API_KEY ?? "";
/**
 * On the live site only a live key counts: a sandbox key there would let test cards buy real
 * tickets. Sandbox keys work on previews and locally.
 */
export const bachsEnabled = () =>
  process.env.VERCEL_ENV === "production" ? key().startsWith("sk_live_") : key().startsWith("sk_live_") || key().startsWith("sk_sandbox_");
const api = () => (key().startsWith("sk_sandbox_") ? "https://sandbox-api.bachs.io" : "https://api.bachs.io");

/** Money is a decimal string in Bachs ("21.00"), never minor units. */
const decimal = (amount: number) => amount.toFixed(2);

export type CheckoutRequest = {
  reference: string;
  amount: number;
  currency: "USD";
  email: string;
  name: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
};

/** Opens a hosted Bachs checkout for one order. Returns the page to send the buyer to. */
export async function createCheckout(order: CheckoutRequest): Promise<{ checkoutUrl: string; checkoutId: string }> {
  const response = await fetch(`${api()}/v1/checkout-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/json",
      // A retry of the same order never opens a second checkout.
      "Idempotency-Key": `checkout-${order.reference}`,
    },
    body: JSON.stringify({
      pricing: { currency: order.currency, amount: decimal(order.amount) },
      customer: { email: order.email, name: order.name },
      reference: order.reference,
      success_url: order.successUrl,
      cancel_url: order.cancelUrl,
      metadata: order.metadata,
      expires_in_minutes: 60,
    }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.checkout_url !== "string") {
    throw new Error(`Bachs checkout failed (${response.status}): ${result?.error_code ?? ""} ${result?.detail ?? ""}`.trim());
  }
  return { checkoutUrl: result.checkout_url, checkoutId: result.checkout_id };
}

const PAID = new Set(["succeeded", "accepted", "overpaid"]);

export type CheckoutState =
  | { paid: true; reference: string; amount: number; currency: string; metadata: Record<string, unknown> }
  | { paid: false; reference: string | null }
  | "unavailable";

/** Asks Bachs whether a checkout was paid. The redirect alone is never taken as proof. */
export async function getCheckout(checkoutId: string): Promise<CheckoutState> {
  if (!bachsEnabled() || !/^[A-Za-z0-9_-]{1,128}$/.test(checkoutId)) return "unavailable";
  try {
    const response = await fetch(`${api()}/v1/checkout-sessions/${checkoutId}`, {
      headers: { Authorization: `Bearer ${key()}` },
      cache: "no-store",
    });
    if (response.status === 404) return { paid: false, reference: null };
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) return "unavailable";
    const reference = typeof result.reference === "string" ? result.reference : null;
    const paid = result.status === "completed" || PAID.has(String(result.charge?.status ?? "").toLowerCase());
    if (!paid || !reference) return { paid: false, reference };
    return { paid: true, reference, amount: Number(result.amount), currency: String(result.currency), metadata: result.metadata ?? {} };
  } catch {
    return "unavailable";
  }
}

/**
 * Checks a webhook delivery's X-Bachs-Signature-V2 header ("t=<seconds>,v1=<hex>[,v1=<hex>]"):
 * an HMAC-SHA256 of "<t>.<raw body>" with the endpoint's signing secret, at most 5 minutes old.
 * Any v1 may match, so deliveries keep verifying while a secret is being rotated.
 */
export function verifyWebhook(raw: string, header: string, secret: string, now = Date.now()) {
  const parts = header.split(",").map((p) => p.trim().split("=", 2) as [string, string]);
  const t = Number(parts.find(([k]) => k === "t")?.[1]);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex"));
  return parts
    .filter(([k, v]) => k === "v1" && v)
    .some(([, v]) => v.length === expected.length && timingSafeEqual(Buffer.from(v), expected));
}
