import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";

/**
 * Everything the admin area reads. Each function checks the session first, so no page or export
 * can reach the records without a signed-in admin.
 */

export const PAGE_SIZE = 50;

export const SUBMISSION_STATUSES = [
  { id: "received", label: "Received" },
  { id: "under_review", label: "Under review" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Declined" },
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number]["id"];

export const VOLUNTEER_STATUSES = SUBMISSION_STATUSES;

export const TICKET_STATUSES = [
  { id: "reserved", label: "Reserved" },
  { id: "pending", label: "Awaiting payment" },
  { id: "paid", label: "Paid" },
  { id: "cancelled", label: "Cancelled" },
] as const;
/** Ticket list filters: the statuses plus "checked in". */
export const TICKET_FILTERS = [...TICKET_STATUSES, { id: "checked-in", label: "Checked in" }] as const;

export const statusLabel = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((s) => s.id === id)?.label ?? id;

export type Submission = {
  reference: string; name: string; email: string; capacity: string; organisation: string; track: string;
  format: string; title: string; abstract: string; status: string; created_at: Date;
  decided_at: Date | null; decided_by: string | null;
  paper_pathname: string | null; paper_filename: string | null; paper_size: number | null; paper_uploaded_at: Date | null;
};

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
    select *, count(*) over ()::int as total from submissions
    where true
    ${q ? sql`and (reference ilike ${like(q)} or name ilike ${like(q)} or email ilike ${like(q)} or title ilike ${like(q)} or organisation ilike ${like(q)})` : sql``}
    ${status ? sql`and status = ${status}` : sql``}
    order by created_at desc
    limit ${limit} offset ${offset}`;
  return { rows, total: rows[0]?.total ?? 0, page };
}

export async function getSubmission(reference: string) {
  await requireAdmin();
  const sql = await db();
  const [row] = await sql<Submission[]>`select * from submissions where reference = ${reference}`;
  return row ?? null;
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

export async function getTicket(reference: string) {
  await requireAdmin();
  const sql = await db();
  const [row] = await sql<Ticket[]>`select * from tickets where reference = ${reference}`;
  return row ? toTicket(row) : null;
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

export async function overview() {
  await requireAdmin();
  const sql = await db();
  const [papers, tickets, interest, log, latestPapers, latestTickets] = await Promise.all([
    sql<{ status: string; count: number }[]>`select status, count(*)::int as count from submissions group by status`,
    sql<{ orders: number; people: number; paid: number; checked_in: number }[]>`
      select count(*)::int as orders,
             coalesce(sum(quantity), 0)::int as people,
             count(*) filter (where status = 'paid')::int as paid,
             coalesce(sum(quantity) filter (where checked_in_at is not null), 0)::int as checked_in
      from tickets where status <> 'cancelled'`,
    sql<{ count: number }[]>`select count(*)::int as count from interest`,
    sql<LogEntry[]>`
      select at, email, action, reference, detail from admin_log order by at desc limit 12`,
    sql<Submission[]>`select * from submissions order by created_at desc limit 5`,
    sql<Ticket[]>`select * from tickets order by created_at desc limit 5`,
  ]);
  const byStatus = Object.fromEntries(papers.map((p) => [p.status, p.count])) as Record<string, number>;
  return {
    papers: { total: papers.reduce((n, p) => n + p.count, 0), byStatus },
    tickets: tickets[0],
    interest: interest[0].count,
    log,
    latestPapers,
    latestTickets: latestTickets.map(toTicket),
  };
}

export type LogEntry = { at: Date; email: string; action: string; reference: string; detail: string };

export async function listActivity(f: Filters) {
  await requireAdmin();
  const sql = await db();
  const { limit, offset, page } = bounds(f);
  const q = f.q?.trim();
  const rows = await sql<(LogEntry & { total: number })[]>`
    select at, email, action, reference, detail, count(*) over ()::int as total from admin_log
    where true ${q ? sql`and (email ilike ${like(q)} or action ilike ${like(q)} or reference ilike ${like(q)})` : sql``}
    order by at desc
    limit ${limit} offset ${offset}`;
  return { rows, total: rows[0]?.total ?? 0, page };
}

/** The small numbers beside each section in the sidebar. */
export async function navCounts() {
  await requireAdmin();
  const sql = await db();
  const [row] = await sql<{ papers: number; tickets: number; interest: number; volunteers: number }[]>`
    select (select count(*) from submissions)::int as papers,
           (select count(*) from volunteers)::int as volunteers,
           (select count(*) from tickets where status <> 'cancelled')::int as tickets,
           (select count(*) from interest)::int as interest`;
  return row;
}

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

export async function getVolunteer(reference: string) {
  await requireAdmin();
  const sql = await db();
  const [row] = await sql<Volunteer[]>`select * from volunteers where reference = ${reference}`;
  return row ?? null;
}
