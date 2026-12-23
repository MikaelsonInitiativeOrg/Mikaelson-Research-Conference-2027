"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { ADMIN_ROLES, adminEmails, endSession, logAdmin, redeemSignInLink, requireAdmin, sendSignInLink, type AdminRole } from "@/lib/admin/auth";
import {
  DECISIONS,
  RECOMMENDATIONS,
  REVIEW_SLOTS,
  REVIEW_STATUSES,
  SCREENING,
  SUBMISSION_STATUSES,
  VOLUNTEER_STATUSES,
  statusLabel,
  type Message,
  type Plain,
  type Review,
} from "@/lib/admin/data";
import { EARLY_BIRD, GROUP_DISCOUNT, TICKETS, TRACKS } from "@/lib/content";
import { db } from "@/lib/db";
import { adminAddedEmail, decisionEmail, pricesAnnouncedEmail, sendAll, sendOne, uploadLinkEmail, workflowEmail, type WorkflowKind } from "@/lib/email";
import { origin } from "@/lib/origin";
import { blobEnabled, newUploadLink, revokeUploadLink } from "@/lib/papers";
import { isEmail, logMessage } from "@/lib/store";
import { earlyBirdOpen, priceLabel } from "@/lib/tickets";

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
export async function decidePaper(reference: string, status: string): Promise<Result<{ status: string; decided_at: string; decided_by: string; messages?: Plain<Message>[] }>> {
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
  if (emailed) {
    const email = decisionEmail({ reference, ...row }, status as "accepted" | "declined", uploadUrl);
    after(() => sendAll([email]));
    await logMessage(reference, "decision", email.subject, status === "accepted" ? "Accepted" : "Declined", row.email, admin);
  }
  await logAdmin(admin, `Marked paper ${statusLabel(DECISIONS, status).toLowerCase()}`, reference, emailed ? `Emailed ${row.email}` : "");
  return {
    ok: true, status, decided_at: row.decided_at.toISOString(), decided_by: admin,
    message: emailed ? `Saved. ${row.name} is being emailed the decision.` : "Saved.",
    messages: emailed ? await messagesFor(reference) : undefined,
  };
}

/** Emails the author a fresh upload link for an accepted paper. Any earlier link stops working. */
export async function resendUploadLink(reference: string): Promise<Result> {
  const admin = await requireAdmin("super_admin");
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

// ── The review workflow ──

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);
const plainRows = <T,>(rows: T[]) => JSON.parse(JSON.stringify(rows)) as Plain<T>[];

async function messagesFor(reference: string) {
  const sql = await db();
  return plainRows(await sql<Message[]>`select * from messages where reference = ${reference} order by sent_at desc`);
}
async function reviewsFor(reference: string) {
  const sql = await db();
  return plainRows(await sql<Review[]>`select * from reviews where reference = ${reference} order by slot`);
}

/** Step 3: initial eligibility and relevance screening. */
export async function screenPaper(reference: string, screening: string, note: string): Promise<Result<{ screening: string; screening_note: string }>> {
  const admin = await requireAdmin();
  if (!SCREENING.some((s) => s.id === screening)) return { ok: false, error: "Choose a screening result." };
  const sql = await db();
  const [row] = await sql<{ screening: string; screening_note: string }[]>`
    update submissions set screening = ${screening}, screening_note = ${note.trim().slice(0, 2000)}
    where reference = ${reference} returning screening, screening_note`;
  if (!row) return { ok: false, error: "That submission was not found. Refresh and try again." };
  await logAdmin(admin, `Screened paper: ${statusLabel(SCREENING, screening).toLowerCase()}`, reference, note.trim().slice(0, 200));
  return { ok: true, ...row, message: "Screening saved." };
}

/** Step 4: moves a submission to another track. The author's own choice is kept as it was. */
export async function assignTrack(reference: string, track: string): Promise<Result<{ assigned_track: string | null }>> {
  const admin = await requireAdmin();
  if (track && !TRACKS.some((t) => t.id === track)) return { ok: false, error: "Choose a track." };
  const sql = await db();
  const [row] = await sql<{ track: string; assigned_track: string | null }[]>`
    update submissions set assigned_track = ${track || null} where reference = ${reference} returning track, assigned_track`;
  if (!row) return { ok: false, error: "That submission was not found. Refresh and try again." };
  // Choosing the author's own track again clears the reassignment.
  if (row.assigned_track === row.track) await sql`update submissions set assigned_track = null where reference = ${reference}`;
  const assigned = row.assigned_track === row.track ? null : row.assigned_track;
  await logAdmin(admin, assigned ? `Moved paper to ${statusLabel(TRACKS.map((t) => ({ id: t.id, label: t.title })), assigned)}` : "Kept paper in its chosen track", reference);
  return { ok: true, assigned_track: assigned, message: "Track saved." };
}

export type ReviewInput = { reviewer_name: string; reviewer_email: string; status: string; recommendation: string; comments: string; conflict: boolean; conflict_note: string };

/** Steps 4 and 5: assigns a reviewer to one of the two slots, and records their progress and recommendation. */
export async function saveReview(reference: string, slot: number, input: ReviewInput): Promise<Result<{ reviews: Plain<Review>[]; status?: string }>> {
  const admin = await requireAdmin();
  if (!REVIEW_SLOTS.some((s) => s.slot === slot)) return { ok: false, error: "Unknown reviewer slot." };
  const name = input.reviewer_name.trim().slice(0, 120), email = input.reviewer_email.trim().slice(0, 200);
  if (!name) return { ok: false, error: "Enter the reviewer's name." };
  if (email && !isEmail(email)) return { ok: false, error: "Enter the reviewer's email address in full, or leave it empty." };
  if (!REVIEW_STATUSES.some((s) => s.id === input.status)) return { ok: false, error: "Choose the review's status." };
  if (input.recommendation && !RECOMMENDATIONS.some((r) => r.id === input.recommendation)) return { ok: false, error: "Choose a recommendation." };
  const sql = await db();
  const entry = {
    reference, slot, reviewer_name: name, reviewer_email: email, status: input.status, recommendation: input.recommendation,
    comments: input.comments.trim().slice(0, 8000), conflict: Boolean(input.conflict), conflict_note: input.conflict_note.trim().slice(0, 1000), assigned_by: admin,
  };
  const exists = await sql`select 1 from submissions where reference = ${reference}`;
  if (!exists.length) return { ok: false, error: "That submission was not found. Refresh and try again." };
  await sql`
    insert into reviews ${sql(entry)}
    on conflict (reference, slot) do update set reviewer_name = excluded.reviewer_name, reviewer_email = excluded.reviewer_email,
      status = excluded.status, recommendation = excluded.recommendation, comments = excluded.comments,
      conflict = excluded.conflict, conflict_note = excluded.conflict_note, updated_at = now()`;
  // Assigning a reviewer moves a newly received submission into review.
  const [moved] = await sql<{ status: string }[]>`update submissions set status = 'under_review' where reference = ${reference} and status = 'received' returning status`;
  const role = REVIEW_SLOTS.find((s) => s.slot === slot)!.label.toLowerCase();
  await logAdmin(admin, `Saved ${role}`, reference, `${name}, ${statusLabel(REVIEW_STATUSES, input.status).toLowerCase()}${input.conflict ? ", conflict declared" : ""}`);
  return { ok: true, reviews: await reviewsFor(reference), ...(moved ? { status: moved.status } : {}), message: "Review saved." };
}

export async function removeReview(reference: string, slot: number): Promise<Result<{ reviews: Plain<Review>[] }>> {
  const admin = await requireAdmin();
  const sql = await db();
  const [row] = await sql<{ reviewer_name: string }[]>`delete from reviews where reference = ${reference} and slot = ${slot} returning reviewer_name`;
  if (!row) return { ok: false, error: "That reviewer was already removed. Refresh to see the latest." };
  await logAdmin(admin, "Removed reviewer", reference, row.reviewer_name);
  return { ok: true, reviews: await reviewsFor(reference), message: `${row.reviewer_name} removed.` };
}

/** Step 6: the track's consolidated recommendation, sent on to the Conference Director. */
export async function recommendPaper(reference: string, recommendation: string, note: string): Promise<Result<{ recommendation: string; recommendation_note: string; recommended_at: string | null; recommended_by: string | null }>> {
  const admin = await requireAdmin();
  if (recommendation && !RECOMMENDATIONS.some((r) => r.id === recommendation)) return { ok: false, error: "Choose a recommendation." };
  const sql = await db();
  const [row] = await sql<{ recommendation: string; recommendation_note: string; recommended_at: Date | null; recommended_by: string | null }[]>`
    update submissions set recommendation = ${recommendation}, recommendation_note = ${note.trim().slice(0, 4000)},
      recommended_at = ${recommendation ? sql`now()` : null}, recommended_by = ${recommendation ? admin : null}
    where reference = ${reference} returning recommendation, recommendation_note, recommended_at, recommended_by`;
  if (!row) return { ok: false, error: "That submission was not found. Refresh and try again." };
  await logAdmin(admin, recommendation ? `Recommended: ${statusLabel(RECOMMENDATIONS, recommendation).toLowerCase()}` : "Cleared the track recommendation", reference);
  return { ok: true, ...row, recommended_at: iso(row.recommended_at), message: recommendation ? "Recommendation sent to the Conference Director." : "Recommendation cleared." };
}

type Contributor = { reference: string; name: string; email: string; title: string; track: string; format: string; status: string };
async function contributor(reference: string) {
  const sql = await db();
  const [row] = await sql<Contributor[]>`select reference, name, email, title, coalesce(assigned_track, track) as track, format, status from submissions where reference = ${reference}`;
  return row;
}

/** Step D: asks the author for changes, with a deadline, and holds the decision until they come back. */
export async function requestRevision(reference: string, note: string, due: string): Promise<Result<{ status: string; revision_note: string; revision_due: string; revision_requested_at: string | null; revision_received_at: null; messages: Plain<Message>[] }>> {
  const admin = await requireAdmin();
  const text = note.trim().slice(0, 8000);
  if (!text) return { ok: false, error: "Write the changes you are asking for." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return { ok: false, error: "Choose the date the revision is due." };
  const s = await contributor(reference);
  if (!s) return { ok: false, error: "That submission was not found. Refresh and try again." };
  if (s.status === "accepted" || s.status === "declined") return { ok: false, error: "This submission already has a final decision." };
  const sql = await db();
  const [row] = await sql<{ revision_requested_at: Date }[]>`
    update submissions set status = 'revision', revision_note = ${text}, revision_due = ${due}, revision_requested_at = now(), revision_received_at = null
    where reference = ${reference} returning revision_requested_at`;
  const dueLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${due}T00:00:00Z`));
  const email = workflowEmail("revision", s, text, { due: dueLabel });
  after(() => sendAll([email]));
  await logMessage(reference, "revision", email.subject, text, s.email, admin);
  await logAdmin(admin, "Requested a revision", reference, `Due ${due}, emailed ${s.email}`);
  return { ok: true, status: "revision", revision_note: text, revision_due: due, revision_requested_at: iso(row.revision_requested_at), revision_received_at: null, messages: await messagesFor(reference), message: `${s.name} is being emailed the revision request.` };
}

/** Records that the revised submission came back, and returns it to review. */
export async function markRevisionReceived(reference: string): Promise<Result<{ status: string; revision_received_at: string | null }>> {
  const admin = await requireAdmin();
  const sql = await db();
  const [row] = await sql<{ revision_received_at: Date }[]>`
    update submissions set revision_received_at = now(), status = 'under_review'
    where reference = ${reference} and status = 'revision' returning revision_received_at`;
  if (!row) return { ok: false, error: "No revision is outstanding for this submission. Refresh to see the latest." };
  await logAdmin(admin, "Received a revision", reference);
  return { ok: true, status: "under_review", revision_received_at: iso(row.revision_received_at), message: "Revision received. The submission is back under review." };
}

/**
 * Steps B, E and F: a clarification request, the post-acceptance instructions for the assigned
 * format, and the final presentation confirmation. The wording comes from the admin.
 */
export async function sendWorkflowMessage(reference: string, kind: Exclude<WorkflowKind, "revision">, text: string, withUpload = false): Promise<Result<{ messages: Plain<Message>[]; instructions_sent_at?: string | null; confirmed_at?: string | null }>> {
  const admin = await requireAdmin();
  if (!["clarification", "instructions", "confirmation"].includes(kind)) return { ok: false, error: "Unknown message." };
  const body = text.trim().slice(0, 8000);
  if (!body) return { ok: false, error: "Write the message first." };
  const s = await contributor(reference);
  if (!s) return { ok: false, error: "That submission was not found. Refresh and try again." };
  if (kind !== "clarification" && s.status !== "accepted") return { ok: false, error: "Only accepted submissions get instructions and a confirmation." };
  if (withUpload && !blobEnabled()) return { ok: false, error: "Paper uploads are not switched on yet: the Blob store is not connected." };
  const uploadUrl = withUpload ? await newUploadLink(reference) : undefined;
  const email = workflowEmail(kind, s, body, { uploadUrl });
  after(() => sendAll([email]));
  const sql = await db();
  let stamp: Date | undefined;
  if (kind === "instructions") [{ instructions_sent_at: stamp }] = await sql<{ instructions_sent_at: Date }[]>`update submissions set instructions_sent_at = now() where reference = ${reference} returning instructions_sent_at`;
  if (kind === "confirmation") [{ confirmed_at: stamp }] = await sql<{ confirmed_at: Date }[]>`update submissions set confirmed_at = now() where reference = ${reference} returning confirmed_at`;
  await logMessage(reference, kind, email.subject, body, s.email, admin);
  await logAdmin(admin, `Sent ${kind === "clarification" ? "a clarification request" : kind === "instructions" ? "post-acceptance instructions" : "the presentation confirmation"}`, reference, `Emailed ${s.email}`);
  return {
    ok: true, messages: await messagesFor(reference),
    ...(kind === "instructions" ? { instructions_sent_at: iso(stamp) } : {}),
    ...(kind === "confirmation" ? { confirmed_at: iso(stamp) } : {}),
    message: `Sent to ${s.email}.`,
  };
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
  const admin = await requireAdmin("super_admin");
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

/**
 * Emails everyone who reserved a ticket before prices were set, once: the prices are out and they
 * can now buy. Each reservation is marked before sending, so pressing the button twice (or two
 * admins at once) never emails anyone twice; a reservation whose email fails is unmarked so it
 * can be retried.
 */
export async function emailReserversAboutPrices(): Promise<Result<{ emailed: string[]; emailed_at: string }>> {
  const admin = await requireAdmin("super_admin");
  const sql = await db();
  const claimed = await sql<{ reference: string; name: string; email: string; quantity: number }[]>`
    update tickets set prices_emailed_at = now()
    where status = 'reserved' and prices_emailed_at is null
    returning reference, name, email, quantity`;
  if (!claimed.length) return { ok: false, error: "Everyone who reserved has already been emailed." };

  // One email per person, however many reservations they made.
  const people = new Map<string, { name: string; email: string; reservations: { reference: string; quantity: number }[] }>();
  for (const row of claimed) {
    const key = row.email.trim().toLowerCase();
    const person = people.get(key) ?? { name: row.name, email: row.email.trim(), reservations: [] };
    person.reservations.push({ reference: row.reference, quantity: row.quantity });
    people.set(key, person);
  }

  const ticketsUrl = `${await origin()}/tickets`;
  const tiers = TICKETS.map((t) => ({ title: t.title, price: `${priceLabel(t)} (or ${priceLabel(t, 1, "USD")} from abroad)`, body: t.body }));
  const offers = [
    ...(earlyBirdOpen() ? [`Early bird: every ticket is ${EARLY_BIRD.percent}% off until ${EARLY_BIRD.untilLabel}.`] : []),
    `Groups of ${GROUP_DISCOUNT.minQuantity} or more Student or Academic tickets in one order get ${GROUP_DISCOUNT.percent}% off.`,
  ];

  const failed: string[] = [];
  let sent = 0;
  for (const person of people.values()) {
    const email = pricesAnnouncedEmail(person, ticketsUrl, tiers, offers);
    const result = await sendOne(email).catch((error) => ({ outcome: "failed" as const, error: String(error) }));
    const refs = person.reservations.map((r) => r.reference);
    if (result.outcome === "failed") {
      failed.push(...refs);
    } else {
      sent += 1;
      for (const reference of refs) await logMessage(reference, "prices", email.subject, "Ticket prices announced", person.email, admin);
    }
    await new Promise((resolve) => setTimeout(resolve, 550)); // stay under the email provider's rate limit
  }
  if (failed.length) await sql`update tickets set prices_emailed_at = null where reference in ${sql(failed)}`;

  await logAdmin(admin, "Emailed reservers the ticket prices", "", `${sent} sent, ${failed.length} reservations failed`);
  const emailed = claimed.map((r) => r.reference).filter((reference) => !failed.includes(reference));
  return {
    ok: true,
    emailed,
    emailed_at: new Date().toISOString(),
    message: failed.length
      ? `Emailed ${sent} ${sent === 1 ? "person" : "people"}. ${failed.length} could not be emailed; press the button again to retry them.`
      : `Emailed ${sent} ${sent === 1 ? "person" : "people"} about the ticket prices.`,
  };
}

// ── Team access ──

const roleLabel = (role: AdminRole) => ADMIN_ROLES.find((r) => r.id === role)?.label ?? role;
const isRole = (role: string): role is AdminRole => ADMIN_ROLES.some((r) => r.id === role);

/** Lets someone sign in to the admin and emails them to say so. Only full-access admins can do this. */
export async function addAdmin(emailInput: string, role: string): Promise<Result<{ email: string; role: AdminRole; added_by: string; created_at: string }>> {
  const admin = await requireAdmin("super_admin");
  const email = emailInput.trim().toLowerCase();
  if (!isEmail(email)) return { ok: false, error: "Enter a full email address, like name@mikaelsoninitiative.org." };
  if (!isRole(role)) return { ok: false, error: "Choose what they can see." };
  if (adminEmails().includes(email)) return { ok: false, error: `${email} is an owner and already has full access.` };
  const sql = await db();
  const [row] = await sql<{ created_at: Date }[]>`
    insert into admin_users (email, role, added_by) values (${email}, ${role}, ${admin})
    on conflict (email) do nothing returning created_at`;
  if (!row) return { ok: false, error: `${email} already has access. Change their access in the list instead.` };
  await logAdmin(admin, `Gave admin access (${roleLabel(role)})`, email);
  const href = `${await origin()}/admin/sign-in`;
  after(() => sendAll([adminAddedEmail(email, admin, roleLabel(role), href)]).catch((e) => console.error("Admin invite email failed:", e)));
  return { ok: true, message: `${email} can now sign in. We emailed them.`, email, role, added_by: admin, created_at: row.created_at.toISOString() };
}

export async function changeAdminRole(emailInput: string, role: string): Promise<Result<{ role: AdminRole }>> {
  const admin = await requireAdmin("super_admin");
  const email = emailInput.trim().toLowerCase();
  if (!isRole(role)) return { ok: false, error: "Choose what they can see." };
  if (email === admin) return { ok: false, error: "You cannot change your own access. Ask another full-access admin." };
  const sql = await db();
  const rows = await sql`update admin_users set role = ${role} where email = ${email} returning email`;
  if (!rows.length) return { ok: false, error: "This person is set in the site settings and cannot be changed here." };
  await logAdmin(admin, `Changed admin access to ${roleLabel(role)}`, email);
  return { ok: true, message: `${email} now has ${roleLabel(role).toLowerCase()}.`, role };
}

/** Takes access away at once: their sign-in links and open sessions stop working. */
export async function removeAdmin(emailInput: string): Promise<Result> {
  const admin = await requireAdmin("super_admin");
  const email = emailInput.trim().toLowerCase();
  if (email === admin) return { ok: false, error: "You cannot remove yourself. Ask another full-access admin." };
  const sql = await db();
  const rows = await sql`delete from admin_users where email = ${email} returning email`;
  if (!rows.length) return { ok: false, error: "This person is set in the site settings and cannot be removed here." };
  await sql`delete from admin_sessions where email = ${email}`;
  await sql`delete from admin_tokens where email = ${email}`;
  await logAdmin(admin, "Removed admin access", email);
  return { ok: true, message: `${email} can no longer sign in.` };
}
