"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { endSession, logAdmin, redeemSignInLink, requireAdmin, sendSignInLink } from "@/lib/admin/auth";
import { SUBMISSION_STATUSES, VOLUNTEER_STATUSES, statusLabel, type SubmissionStatus } from "@/lib/admin/data";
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

// ── Papers ──

export async function setDecision(_: unknown, form: FormData) {
  const admin = await requireAdmin();
  const reference = field(form, "reference");
  const status = field(form, "status") as SubmissionStatus;
  if (!SUBMISSION_STATUSES.some((s) => s.id === status)) return { error: "Choose a decision." };

  const sql = await db();
  const [row] = await sql<{ reference: string; name: string; email: string; title: string; track: string; format: string }[]>`
    update submissions set status = ${status}, decided_at = now(), decided_by = ${admin}
    where reference = ${reference} and status <> ${status}
    returning reference, name, email, title, track, format`;
  if (!row) return { error: "Nothing changed: the paper already has that decision." };

  // Only an accepted paper has a working upload link; any other decision switches it off.
  const uploadUrl = status === "accepted" && blobEnabled() ? await newUploadLink(reference) : undefined;
  if (status !== "accepted") await revokeUploadLink(reference);

  const emailed = status === "accepted" || status === "declined";
  if (emailed) after(() => sendAll([decisionEmail(row, status, uploadUrl)]));
  await logAdmin(admin, `Marked paper ${statusLabel(SUBMISSION_STATUSES, status).toLowerCase()}`, reference, emailed ? `Emailed ${row.email}` : "");

  revalidatePath("/admin", "layout");
  return { saved: emailed ? `Saved. ${row.name} is being emailed the decision.` : "Saved." };
}

/** Emails the author a fresh upload link for an accepted paper. Any earlier link stops working. */
export async function resendUploadLink(_: unknown, form: FormData) {
  const admin = await requireAdmin();
  const reference = field(form, "reference");
  if (!blobEnabled()) return { error: "Paper uploads are not switched on yet: the Blob store is not connected." };
  const sql = await db();
  const [row] = await sql<{ reference: string; name: string; email: string; title: string; track: string; format: string }[]>`
    select reference, name, email, title, track, format from submissions where reference = ${reference} and status = 'accepted'`;
  if (!row) return { error: "Only accepted papers can be sent an upload link." };

  const url = await newUploadLink(reference);
  after(() => sendAll([uploadLinkEmail(row, url)]));
  await logAdmin(admin, "Sent upload link", reference, `Emailed ${row.email}`);
  revalidatePath("/admin", "layout");
  return { saved: `A new upload link is on its way to ${row.email}.` };
}

// ── Volunteers ──

/** Records a decision on a volunteer application. Nothing is emailed: the Institute writes to volunteers itself. */
export async function setVolunteerStatus(_: unknown, form: FormData) {
  const admin = await requireAdmin();
  const reference = field(form, "reference");
  const status = field(form, "status");
  if (!VOLUNTEER_STATUSES.some((s) => s.id === status)) return { error: "Choose a decision." };
  const sql = await db();
  const [row] = await sql<{ name: string }[]>`
    update volunteers set status = ${status}, decided_at = now(), decided_by = ${admin}
    where reference = ${reference} and status <> ${status} returning name`;
  if (!row) return { error: "Nothing changed: the application already has that decision." };
  await logAdmin(admin, `Marked volunteer ${statusLabel(VOLUNTEER_STATUSES, status).toLowerCase()}`, reference);
  revalidatePath("/admin", "layout");
  return { saved: "Saved." };
}

// ── Tickets ──

async function ticketChange(form: FormData, action: string, change: (sql: Awaited<ReturnType<typeof db>>, reference: string) => PromiseLike<readonly unknown[]>) {
  const admin = await requireAdmin();
  const reference = field(form, "reference");
  const sql = await db();
  const rows = await change(sql, reference);
  if (rows.length) await logAdmin(admin, action, reference);
  revalidatePath("/admin", "layout");
}

export async function checkIn(form: FormData) {
  await ticketChange(form, "Checked in ticket", (sql, ref) =>
    sql`update tickets set checked_in_at = now() where reference = ${ref} and status <> 'cancelled' and checked_in_at is null returning reference`);
}

export async function undoCheckIn(form: FormData) {
  await ticketChange(form, "Undid check-in", (sql, ref) =>
    sql`update tickets set checked_in_at = null where reference = ${ref} and checked_in_at is not null returning reference`);
}

export async function cancelTicket(form: FormData) {
  await ticketChange(form, "Cancelled ticket", (sql, ref) =>
    sql`update tickets set status = 'cancelled', cancelled_at = now(), checked_in_at = null where reference = ${ref} and status <> 'cancelled' returning reference`);
}

/** Puts a cancelled ticket back to what it was: paid if a payment was recorded, otherwise reserved or awaiting payment. */
export async function restoreTicket(form: FormData) {
  await ticketChange(form, "Restored ticket", (sql, ref) =>
    sql`update tickets
        set status = case when paid_at is not null then 'paid' when amount is null then 'reserved' else 'pending' end,
            cancelled_at = null
        where reference = ${ref} and status = 'cancelled' returning reference`);
}
