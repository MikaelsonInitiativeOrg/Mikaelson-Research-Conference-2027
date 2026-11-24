import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";

/**
 * Everything the admin area reads. Each function checks the session first, so no page or export
 * can reach the records without a signed-in admin.
 */

export const PAGE_SIZE = 50;

export { SUBMISSION_STATUSES, TICKET_FILTERS, TICKET_STATUSES, VOLUNTEER_STATUSES, statusLabel, type SubmissionStatus } from "@/lib/admin/statuses";
import { SUBMISSION_STATUSES, TICKET_FILTERS, VOLUNTEER_STATUSES } from "@/lib/admin/statuses";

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

// ── The workspace ──
// The admin loads everything it shows in one request, so moving between records, searching and
// filtering happen in the browser with no further waiting. Conference numbers are small enough
// for this; WORKSPACE_LIMIT keeps a very busy list from growing without bound.

export const WORKSPACE_LIMIT = 2000;

/** A row as the browser receives it: dates arrive as ISO strings. */
export type Plain<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };
const plain = <T,>(rows: T[]) => JSON.parse(JSON.stringify(rows)) as Plain<T>[];

export async function loadWorkspace() {
  await requireAdmin();
  const sql = await db();
  const [papers, tickets, volunteers, interest, activity] = await Promise.all([
    sql<Submission[]>`select * from submissions order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<Ticket[]>`select * from tickets order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<Volunteer[]>`select * from volunteers order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<Interest[]>`select * from interest order by created_at desc limit ${WORKSPACE_LIMIT}`,
    sql<LogEntry[]>`select at, email, action, reference, detail from admin_log order by at desc limit 200`,
  ]);
  return {
    papers: plain(papers),
    tickets: plain(tickets.map((t) => ({ ...t, amount: t.amount === null ? null : Number(t.amount) }))),
    volunteers: plain(volunteers),
    interest: plain(interest),
    activity: plain(activity),
  };
}

export type Workspace = Awaited<ReturnType<typeof loadWorkspace>>;

/** Just the tickets, for the door screen. */
export async function loadDoor() {
  await requireAdmin();
  const sql = await db();
  const rows = await sql<Ticket[]>`select * from tickets order by name limit ${WORKSPACE_LIMIT}`;
  return plain(rows.map((t) => ({ ...t, amount: t.amount === null ? null : Number(t.amount) })));
}
