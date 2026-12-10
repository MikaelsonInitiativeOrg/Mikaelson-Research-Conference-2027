import { db } from "@/lib/db";
import { requireAdmin, requireAdminSession } from "@/lib/admin/auth";

/**
 * Everything the admin area reads. Each function checks the session first, so no page or export
 * can reach the records without a signed-in admin.
 */

export const PAGE_SIZE = 50;

export {
  DECISIONS,
  MESSAGE_KINDS,
  RECOMMENDATIONS,
  RECRUITMENT_STATUSES,
  REVIEW_SLOTS,
  REVIEW_STATUSES,
  SCREENING,
  SUBMISSION_STATUSES,
  TICKET_FILTERS,
  TICKET_STATUSES,
  VOLUNTEER_STATUSES,
  statusLabel,
  type RecruitmentStatus,
  type SubmissionStatus,
} from "@/lib/admin/statuses";
import {
  RECRUITMENT_STATUSES,
  SUBMISSION_STATUSES,
  TICKET_FILTERS,
  VOLUNTEER_STATUSES,
} from "@/lib/admin/statuses";

export type Submission = {
  reference: string; name: string; email: string; capacity: string; organisation: string; track: string;
  format: string; title: string; abstract: string; status: string; created_at: Date;
  decided_at: Date | null; decided_by: string | null;
  paper_pathname: string | null; paper_filename: string | null; paper_size: number | null; paper_uploaded_at: Date | null;
  country: string; keywords: string; coauthors: string; bio: string; screening: string; screening_note: string; assigned_track: string | null;
  recommendation: string; recommendation_note: string; recommended_at: Date | null; recommended_by: string | null;
  revision_note: string; revision_due: string | null; revision_requested_at: Date | null; revision_received_at: Date | null;
  instructions_sent_at: Date | null; confirmed_at: Date | null;
};

/** One reviewer's assignment to a submission. Slot 1 is the specialist, slot 2 the interdisciplinary reader. */
export type Review = {
  reference: string; slot: number; reviewer_name: string; reviewer_email: string; status: string; recommendation: string;
  comments: string; conflict: boolean; conflict_note: string; assigned_at: Date; assigned_by: string; updated_at: Date;
};

/** An email sent to a contributor, for the communication tracker. */
export type Message = { id: number; reference: string; kind: string; subject: string; body: string; sent_to: string; sent_by: string; sent_at: Date };

export type Volunteer = {
  reference: string; name: string; email: string; phone: string; location: string; role: string; custom_role: string;
  availability: string; hours_per_week: number; volunteered_before: boolean; experience: string; linkedin: string; motivation: string;
  cv_pathname: string | null; cv_filename: string | null; cv_size: number | null;
  status: string; decided_at: Date | null; decided_by: string | null; created_at: Date;
};

export type Ticket = {
  reference: string; status: string; name: string; email: string; capacity: string; ticket: string;
  quantity: number; amount: number | null; currency: string; created_at: Date; paid_at: Date | null;
  checked_in_at: Date | null; cancelled_at: Date | null;
};

export type Interest = { email: string; created_at: Date };

export type RecruitmentApplication = {
  reference: string;
  position_slug: string;
  second_choice_slug: string;
  full_name: string;
  email: string;
  city_state: string;
  profession: string;
  portfolio_url: string;
  weekly_hours: string;
  relevant_experience: string;
  deadline_example: string;
  tools: string[];
  expectations_confirmed: string[];
  ndpa_consent: boolean;
  cv_url: string;
  cv_filename: string;
  cv_size: number;
  status: string;
  notification_status?: string;
  notification_error?: string;
  notification_attempts?: number;
  notification_sent_at?: Date | null;
  decided_at: Date | null;
  decided_by: string | null;
  decision_note: string;
  created_at: Date;
};

export type RecruitmentPositionAdmin = {
  id: string;
  slug: string;
  title: string;
  department: string;
  reports_to: string;
  short_description: string;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  deadline: string;
  status: "open" | "closed";
  published: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
  application_count: number;
};

export type Filters = { q?: string; status?: string; page?: number; all?: boolean };

const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const bounds = (f: Filters) => {
  const page = Math.max(1, f.page ?? 1);
  return { limit: f.all ? null : PAGE_SIZE, offset: f.all ? 0 : (page - 1) * PAGE_SIZE, page };
};

export async function listSubmissions(f: Filters) {
  await requireAdmin();
  const sql = await db();
  const { limit, offset, page } = bounds(f);
  const q = f.q?.trim();
  const status = SUBMISSION_STATUSES.some((s) => s.id === f.status) ? f.status : undefined;
  const rows = await sql<(Submission & { total: number })[]>`
    select *, to_char(revision_due, 'YYYY-MM-DD') as revision_due, count(*) over ()::int as total from submissions
    where true
    ${q ? sql`and (reference ilike ${like(q)} or name ilike ${like(q)} or email ilike ${like(q)} or title ilike ${like(q)} or organisation ilike ${like(q)})` : sql``}
    ${status ? sql`and status = ${status}` : sql``}
    order by created_at desc
    limit ${limit} offset ${offset}`;
  return { rows, total: rows[0]?.total ?? 0, page };
}

const toTicket = (row: Ticket & { amount: unknown }) => ({ ...row, amount: row.amount === null ? null : Number(row.amount) });

export async function listTickets(f: Filters) {
  await requireAdmin();
  const sql = await db();
  const { limit, offset, page } = bounds(f);
  const q = f.q?.trim();
  const status = TICKET_FILTERS.some((s) => s.id === f.status) ? f.status : undefined;
  const rows = await sql<(Ticket & { total: number })[]>`
    select *, count(*) over ()::int as total from tickets
    where true
    ${q ? sql`and (reference ilike ${like(q)} or name ilike ${like(q)} or email ilike ${like(q)})` : sql``}
    ${status === "checked-in" ? sql`and checked_in_at is not null` : status ? sql`and status = ${status}` : sql``}
    order by created_at desc
    limit ${limit} offset ${offset}`;
  return { rows: rows.map(toTicket), total: rows[0]?.total ?? 0, page };
}

export async function listInterest(f: Filters) {
  await requireAdmin();
  const sql = await db();
  const { limit, offset, page } = bounds(f);
  const q = f.q?.trim();
  const rows = await sql<(Interest & { total: number })[]>`
    select *, count(*) over ()::int as total from interest
    where true ${q ? sql`and email ilike ${like(q)}` : sql``}
    order by created_at desc
    limit ${limit} offset ${offset}`;
  return { rows, total: rows[0]?.total ?? 0, page };
}

export type LogEntry = { at: Date; email: string; action: string; reference: string; detail: string };

/** Every reviewer assignment, for the reviewer matrix and the conflict register. */
export async function listReviews() {
  await requireAdmin();
  const sql = await db();
  return sql<(Review & { title: string; track: string; assigned_track: string | null })[]>`
    select r.*, s.title, s.track, s.assigned_track from reviews r join submissions s using (reference)
    order by lower(r.reviewer_name), r.reference`;
}

/** Every email sent to contributors, for the communication tracker. */
export async function listMessages() {
  await requireAdmin();
  const sql = await db();
  return sql<Message[]>`select * from messages order by sent_at desc`;
}

/** The small numbers beside each section in the sidebar. */
export async function listVolunteers(f: Filters) {
  await requireAdmin();
  const sql = await db();
  const { limit, offset, page } = bounds(f);
  const q = f.q?.trim();
  const status = VOLUNTEER_STATUSES.some((s) => s.id === f.status) ? f.status : undefined;
  const rows = await sql<(Volunteer & { total: number })[]>`
    select *, count(*) over ()::int as total from volunteers
    where true
    ${q ? sql`and (reference ilike ${like(q)} or name ilike ${like(q)} or email ilike ${like(q)} or location ilike ${like(q)})` : sql``}
    ${status ? sql`and status = ${status}` : sql``}
    order by created_at desc
    limit ${limit} offset ${offset}`;
  return { rows, total: rows[0]?.total ?? 0, page };
}

export async function listRecruitmentApplications(f: Filters & { roleSlug?: string }) {
  await requireAdmin();
  const sql = await db();
  const { limit, offset, page } = bounds(f);
  const q = f.q?.trim();
  const status = f.status && RECRUITMENT_STATUSES.some((s) => s.id === f.status) ? f.status : undefined;
  const roleSlug = f.roleSlug?.trim() || undefined;
  const rows = await sql<(RecruitmentApplication & { total: number })[]>`
    select *, count(*) over()::int as total from recruitment_applications
    where (${status ?? null}::text is null or status = ${status ?? ""})
      and (${roleSlug ?? null}::text is null or position_slug = ${roleSlug ?? ""})
      and (${q ?? null}::text is null or full_name ilike ${like(q ?? "")} or email ilike ${like(q ?? "")} or reference ilike ${like(q ?? "")})
    order by created_at desc
    limit ${limit} offset ${offset}`;
  return { rows, total: rows[0]?.total ?? 0, page };
}

// ── The workspace ──
// The admin loads everything it shows in one request, so moving between records, searching and
// filtering happen in the browser with no further waiting. Conference numbers are small enough
// for this; WORKSPACE_LIMIT keeps a very busy list from growing without bound.

export const WORKSPACE_LIMIT = 2000;

/** A row as the browser receives it: dates arrive as ISO strings. */
export type Plain<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };
const plain = <T,>(rows: T[]) => JSON.parse(JSON.stringify(rows)) as Plain<T>[];

export async function loadWorkspace() {
  const session = await requireAdminSession();
  const sql = await db();
  const [volunteers, recruitment, positions] = await Promise.all([
    sql<Volunteer[]>`select * from volunteers order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<RecruitmentApplication[]>`select * from recruitment_applications order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<RecruitmentPositionAdmin[]>`
      select p.*,
        (select count(*)::int from recruitment_applications a where a.position_slug = p.slug) as application_count
      from recruitment_positions p
      order by p.sort_order asc, p.created_at asc
    `,
  ]);

  if (session.role !== "super_admin") {
    const activity = await sql<LogEntry[]>`
      select at, email, action, reference, detail from admin_log
      where action ilike '%recruitment%' or action ilike '%position%' or action ilike '%volunteer%'
      order by at desc limit 200
    `;
    return {
      role: session.role,
      email: session.email,
      papers: [] as (Plain<Submission> & { reviews: Plain<Review>[]; messages: Plain<Message>[] })[],
      tickets: [] as Plain<Ticket>[],
      volunteers: plain(volunteers),
      interest: [] as Plain<Interest>[],
      recruitment: plain(recruitment),
      positions: plain(positions),
      activity: plain(activity),
    };
  }

  const [papers, reviews, messages, tickets, interest, activity] = await Promise.all([
    sql<Submission[]>`select *, to_char(revision_due, 'YYYY-MM-DD') as revision_due from submissions order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<Review[]>`select * from reviews order by reference, slot`,
    sql<Message[]>`select * from messages order by sent_at desc`,
    sql<Ticket[]>`select * from tickets order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<Interest[]>`select * from interest order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<LogEntry[]>`select at, email, action, reference, detail from admin_log order by at desc limit 200`,
  ]);

  // Each paper carries its two reviews and the emails sent about it, so the workspace has them at hand.
  const reviewsOf = new Map<string, Plain<Review>[]>(), messagesOf = new Map<string, Plain<Message>[]>();
  for (const r of plain(reviews)) reviewsOf.set(r.reference, [...(reviewsOf.get(r.reference) ?? []), r]);
  for (const m of plain(messages)) messagesOf.set(m.reference, [...(messagesOf.get(m.reference) ?? []), m]);
  return {
    role: session.role,
    email: session.email,
    papers: plain(papers).map((p) => ({ ...p, reviews: reviewsOf.get(p.reference) ?? [], messages: messagesOf.get(p.reference) ?? [] })),
    tickets: plain(tickets.map((t) => ({ ...t, amount: t.amount === null ? null : Number(t.amount) }))),
    volunteers: plain(volunteers),
    interest: plain(interest),
    recruitment: plain(recruitment),
    positions: plain(positions),
    activity: plain(activity),
  };
}

export type Workspace = Awaited<ReturnType<typeof loadWorkspace>>;

/** Just the tickets, for the door screen. */
export async function loadDoor() {
  await requireAdmin("super_admin");
  const sql = await db();
  const rows = await sql<Ticket[]>`select * from tickets order by name limit ${WORKSPACE_LIMIT}`;
  return plain(rows.map((t) => ({ ...t, amount: t.amount === null ? null : Number(t.amount) })));
}
