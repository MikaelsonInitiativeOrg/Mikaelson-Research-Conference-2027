import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { db, hasDatabase } from "@/lib/db";

/**
 * Where form entries are kept: the Neon database when DATABASE_URL is set. Local development
 * without it appends to a gitignored .data/<name>.jsonl file so the forms still work end to end.
 * In production without a database the routes say so, and people are told to email instead.
 */

export const canStore = () => hasDatabase() || process.env.NODE_ENV !== "production";

async function toFile(name: string, entry: Record<string, unknown>) {
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, `${name}.jsonl`), JSON.stringify({ ...entry, receivedAt: new Date().toISOString() }) + "\n");
}

export type SubmissionRow = {
  reference: string; name: string; email: string; capacity: string; organisation: string; country: string;
  track: string; format: string; title: string; abstract: string; keywords: string; coauthors: string; bio: string;
};

export async function saveSubmission(entry: SubmissionRow) {
  if (!hasDatabase()) return toFile("submissions", entry);
  const sql = await db();
  await sql`insert into submissions ${sql(entry)}`;
}

/** Records an email sent to a contributor, for the communication tracker. Never throws. */
export async function logMessage(reference: string, kind: string, subject: string, body: string, sentTo: string, sentBy: string) {
  if (!hasDatabase()) return;
  try {
    const sql = await db();
    await sql`insert into messages (reference, kind, subject, body, sent_to, sent_by) values (${reference}, ${kind}, ${subject}, ${body}, ${sentTo}, ${sentBy})`;
  } catch (error) {
    console.error("Logging a message failed:", error);
  }
}

/** Adds an email to the interest list. Returns false when it was already on it. */
export async function saveInterest(email: string) {
  if (!hasDatabase()) {
    await toFile("interest", { email });
    return true;
  }
  const sql = await db();
  const rows = await sql`insert into interest (email) values (${email.toLowerCase()}) on conflict (email) do nothing returning email`;
  return rows.length > 0;
}

export type TicketRow = {
  reference: string; status: "reserved" | "pending" | "paid"; name: string; email: string; capacity: string;
  ticket: string; quantity: number; amount: number | null; currency: string;
  list_amount?: number | null; discount?: string;
};

export async function saveTicket(entry: TicketRow) {
  if (!hasDatabase()) return toFile("tickets", entry);
  const sql = await db();
  await sql`insert into tickets ${sql(entry)}`;
}

/**
 * Marks a Paystack order paid. Returns the order only the first time, so the confirmation page and
 * the webhook can both call it and the buyer still gets one email.
 */
export async function markTicketPaid(reference: string) {
  if (!hasDatabase()) return null;
  const sql = await db();
  const rows = await sql<(TicketRow & { amount: string | null })[]>`
    update tickets set status = 'paid', paid_at = now()
    where reference = ${reference} and status <> 'paid'
    returning reference, status, name, email, capacity, ticket, quantity, amount, currency, discount`;
  if (!rows[0]) return null;
  return { ...rows[0], amount: rows[0].amount === null ? null : Number(rows[0].amount) };
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

export const countWords = (value: string) => (value.trim() ? value.trim().split(/\s+/).length : 0);
