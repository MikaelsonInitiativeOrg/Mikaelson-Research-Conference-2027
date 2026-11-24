import { getAdmin, logAdmin } from "@/lib/admin/auth";
import { SUBMISSION_STATUSES, TICKET_STATUSES, VOLUNTEER_STATUSES, listInterest, listSubmissions, listTickets, listVolunteers, statusLabel } from "@/lib/admin/data";
import { roleName } from "@/lib/volunteers";
import { CAPACITIES, FORMATS, TICKETS, TRACKS } from "@/lib/content";

/**
 * CSV downloads of papers, tickets and the interest list, honouring the page's search and filter.
 * Opens in Excel and Google Sheets. Cells that start like a formula are prefixed so a spreadsheet
 * never runs something a member of the public typed into a form.
 */

const label = (list: { id: string; label?: string; title?: string }[], id: string) => {
  const item = list.find((x) => x.id === id);
  return item?.title ?? item?.label ?? id;
};

const iso = (d: Date | null) => (d ? new Date(d).toISOString() : "");

function cellValue(value: unknown) {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const csv = (head: string[], rows: unknown[][]) =>
  "﻿" + [head, ...rows].map((r) => r.map(cellValue).join(",")).join("\r\n") + "\r\n";

export async function GET(request: Request, { params }: RouteContext<"/admin/export/[kind]">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Sign in to the admin first.", { status: 401 });

  const { kind } = await params;
  const search = new URL(request.url).searchParams;
  const filters = { q: search.get("q") ?? undefined, status: search.get("status") ?? undefined, all: true };
  let body: string;

  if (kind === "papers") {
    const { rows } = await listSubmissions(filters);
    body = csv(
      ["Reference", "Submitted", "Status", "Name", "Email", "Submitting as", "Organisation", "Track", "Way to present", "Title", "Abstract", "Decided", "Decided by", "Full paper", "Full paper uploaded"],
      rows.map((p) => [
        p.reference, iso(p.created_at), statusLabel(SUBMISSION_STATUSES, p.status), p.name, p.email, label(CAPACITIES, p.capacity),
        p.organisation, label(TRACKS, p.track), label(FORMATS, p.format), p.title, p.abstract, iso(p.decided_at), p.decided_by ?? "", p.paper_filename ?? "", iso(p.paper_uploaded_at),
      ]),
    );
  } else if (kind === "tickets") {
    const { rows } = await listTickets(filters);
    body = csv(
      ["Reference", "Ordered", "Status", "Name", "Email", "Attending as", "Ticket", "Admits", "Amount", "Currency", "Paid", "Checked in", "Cancelled"],
      rows.map((t) => [
        t.reference, iso(t.created_at), statusLabel(TICKET_STATUSES, t.status), t.name, t.email, t.capacity ? label(CAPACITIES, t.capacity) : "",
        label(TICKETS, t.ticket), t.quantity, t.amount ?? "", t.currency, iso(t.paid_at), iso(t.checked_in_at), iso(t.cancelled_at),
      ]),
    );
  } else if (kind === "volunteers") {
    const { rows } = await listVolunteers(filters);
    body = csv(
      ["Reference", "Applied", "Status", "Name", "Email", "Phone", "City", "Area", "Availability", "Hours a week", "Volunteered before", "LinkedIn", "Experience", "Why they want to help", "CV"],
      rows.map((v) => [
        v.reference, iso(v.created_at), statusLabel(VOLUNTEER_STATUSES, v.status), v.name, v.email, v.phone, v.location, roleName(v.role, v.custom_role),
        v.availability, v.hours_per_week, v.volunteered_before ? "Yes" : "No", v.linkedin, v.experience, v.motivation, v.cv_filename ?? "",
      ]),
    );
  } else if (kind === "interest") {
    const { rows } = await listInterest(filters);
    body = csv(["Email", "Signed up"], rows.map((r) => [r.email, iso(r.created_at)]));
  } else {
    return new Response("Not found", { status: 404 });
  }

  await logAdmin(admin, `Exported ${kind}`);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="conference-${kind}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
