"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { endSession, logAdmin, redeemSignInLink, requireAdmin, sendSignInLink } from "@/lib/admin/auth";
import { SUBMISSION_STATUSES, VOLUNTEER_STATUSES, statusLabel } from "@/lib/admin/data";
import { db } from "@/lib/db";
import { decisionEmail, sendAll, uploadLinkEmail } from "@/lib/email";
import { blobEnabled, newUploadLink, revokeUploadLink } from "@/lib/papers";

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

// ── Signing in and out ──

export async function requestLink(_: unknown, form: FormData) {
  const email = field(form, "email");
  if (!email) return { error: "Enter your email address." };
  try {
    await sendSignInLink(email);
  } catch (error) {
    console.error("Admin sign-in link failed:", error);
    return { error: "The link could not be sent because of a fault on our side. Try again in a moment." };
  }
  return { sent: email };
}

export async function confirmSignIn(form: FormData) {
  const ok = await redeemSignInLink(field(form, "token"));
  redirect(ok ? "/admin" : "/admin/sign-in?link=expired");
}

export async function signOut() {
  await endSession();
  redirect("/admin/sign-in");
}

// Every action below returns what changed, and the workspace updates the record in place, so
// nothing reloads the whole admin after a click.

type Result<T = object> = ({ ok: true; message?: string } & T) | { ok: false; error: string };

// ── Papers ──

/** Records a decision on a paper. Accepting or declining emails the author; accepting also sends the upload link. */
export async function decidePaper(reference: string, status: string): Promise<Result<{ status: string; decided_at: string; decided_by: string }>> {
  const admin = await requireAdmin();
  if (!SUBMISSION_STATUSES.some((s) => s.id === status)) return { ok: false, error: "Choose a decision." };

  const sql = await db();
  const [row] = await sql<{ name: string; email: string; title: string; track: string; format: string; decided_at: Date }[]>`
    update submissions set status = ${status}, decided_at = now(), decided_by = ${admin}
    where reference = ${reference} and status <> ${status}
    returning name, email, title, track, format, decided_at`;
  if (!row) return { ok: false, error: "That paper already has this decision. Refresh to see the latest." };

  // Only an accepted paper has a working upload link; any other decision switches it off.
  const uploadUrl = status === "accepted" && blobEnabled() ? await newUploadLink(reference) : undefined;
  if (status !== "accepted") await revokeUploadLink(reference);

  const emailed = status === "accepted" || status === "declined";
  if (emailed) after(() => sendAll([decisionEmail({ reference, ...row }, status as "accepted" | "declined", uploadUrl)]));
  await logAdmin(admin, `Marked paper ${statusLabel(SUBMISSION_STATUSES, status).toLowerCase()}`, reference, emailed ? `Emailed ${row.email}` : "");
  return {
    ok: true, status, decided_at: row.decided_at.toISOString(), decided_by: admin,
    message: emailed ? `Saved. ${row.name} is being emailed the decision.` : "Saved.",
  };
}

/** Emails the author a fresh upload link for an accepted paper. Any earlier link stops working. */
export async function resendUploadLink(reference: string): Promise<Result> {
  const admin = await requireAdmin();
  if (!blobEnabled()) return { ok: false, error: "Paper uploads are not switched on yet: the Blob store is not connected." };
  const sql = await db();
  const [row] = await sql<{ reference: string; name: string; email: string; title: string; track: string; format: string }[]>`
    select reference, name, email, title, track, format from submissions where reference = ${reference} and status = 'accepted'`;
  if (!row) return { ok: false, error: "Only accepted papers can be sent an upload link." };

  const url = await newUploadLink(reference);
  after(() => sendAll([uploadLinkEmail(row, url)]));
  await logAdmin(admin, "Sent upload link", reference, `Emailed ${row.email}`);
  return { ok: true, message: `A new upload link is on its way to ${row.email}.` };
}

// ── Volunteers ──

/** Records a decision on a volunteer application. Nothing is emailed: the Institute writes to volunteers itself. */
export async function decideVolunteer(reference: string, status: string): Promise<Result<{ status: string; decided_at: string; decided_by: string }>> {
  const admin = await requireAdmin();
  if (!VOLUNTEER_STATUSES.some((s) => s.id === status)) return { ok: false, error: "Choose a decision." };
  const sql = await db();
  const [row] = await sql<{ decided_at: Date }[]>`
    update volunteers set status = ${status}, decided_at = now(), decided_by = ${admin}
    where reference = ${reference} and status <> ${status} returning decided_at`;
  if (!row) return { ok: false, error: "That application already has this decision. Refresh to see the latest." };
  await logAdmin(admin, `Marked volunteer ${statusLabel(VOLUNTEER_STATUSES, status).toLowerCase()}`, reference);
  return { ok: true, status, decided_at: row.decided_at.toISOString(), decided_by: admin, message: "Saved." };
}

// ── Tickets ──

type TicketState = { status: string; checked_in_at: string | null; cancelled_at: string | null };
const TICKET_CHANGES = {
  checkIn: "Checked in ticket",
  undoCheckIn: "Undid check-in",
  cancel: "Cancelled ticket",
  restore: "Restored ticket",
} as const;

/**
 * Checks a ticket in or out, cancels it or restores it. Restoring puts it back to what it was: paid
 * if a payment was recorded, otherwise reserved or awaiting payment.
 */
export async function changeTicket(reference: string, change: keyof typeof TICKET_CHANGES): Promise<Result<TicketState>> {
  const admin = await requireAdmin();
  if (!(change in TICKET_CHANGES)) return { ok: false, error: "Unknown change." };
  const sql = await db();
  const rows = await (change === "checkIn"
    ? sql<TicketState[]>`update tickets set checked_in_at = now() where reference = ${reference} and status <> 'cancelled' and checked_in_at is null returning status, checked_in_at, cancelled_at`
    : change === "undoCheckIn"
      ? sql<TicketState[]>`update tickets set checked_in_at = null where reference = ${reference} and checked_in_at is not null returning status, checked_in_at, cancelled_at`
      : change === "cancel"
        ? sql<TicketState[]>`update tickets set status = 'cancelled', cancelled_at = now(), checked_in_at = null where reference = ${reference} and status <> 'cancelled' returning status, checked_in_at, cancelled_at`
        : sql<TicketState[]>`update tickets
            set status = case when paid_at is not null then 'paid' when amount is null then 'reserved' else 'pending' end, cancelled_at = null
            where reference = ${reference} and status = 'cancelled' returning status, checked_in_at, cancelled_at`);
  const [row] = rows;
  if (!row) return { ok: false, error: "That ticket has already changed. Refresh to see the latest." };
  await logAdmin(admin, TICKET_CHANGES[change], reference);
  const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);
  return { ok: true, status: row.status, checked_in_at: iso(row.checked_in_at), cancelled_at: iso(row.cancelled_at) };
}
