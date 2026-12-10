import { getAdminSession, logAdmin } from "@/lib/admin/auth";
import {
  MESSAGE_KINDS,
  RECOMMENDATIONS,
  RECRUITMENT_STATUSES,
  REVIEW_SLOTS,
  REVIEW_STATUSES,
  SCREENING,
  SUBMISSION_STATUSES,
  TICKET_STATUSES,
  VOLUNTEER_STATUSES,
  listInterest,
  listMessages,
  listRecruitmentApplications,
  listReviews,
  listSubmissions,
  listTickets,
  listVolunteers,
  statusLabel,
  type Review,
} from "@/lib/admin/data";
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
  const session = await getAdminSession();
  if (!session) return new Response("Sign in to the admin first.", { status: 401 });

  const { kind } = await params;
  if (
    session.role !== "super_admin" &&
    kind !== "recruitment" &&
    kind !== "volunteers"
  ) {
    return new Response("You do not have permission to export this section.", { status: 403 });
  }

  const admin = session.email;
  const search = new URL(request.url).searchParams;
  const filters = {
    q: search.get("q") ?? undefined,
    status: search.get("status") ?? undefined,
    roleSlug: search.get("role") ?? undefined,
    all: true,
  };
  let body: string;

  if (kind === "papers") {
    // The master submission tracker: one row per submission, through every stage of the workflow.
    const [{ rows }, reviews] = await Promise.all([listSubmissions(filters), listReviews()]);
    const slot = (reference: string, n: number) => reviews.find((r) => r.reference === reference && r.slot === n);
    const reviewCells = (r?: Review) => [r?.reviewer_name ?? "", r ? statusLabel(REVIEW_STATUSES, r.status) : "", r?.recommendation ? statusLabel(RECOMMENDATIONS, r.recommendation) : ""];
    body = csv(
      ["Submission ID", "Date received", "Contributor name", "Email", "Institution or organisation", "Country", "Contributor category", "Research title", "Selected track", "Assigned track", "Submission format",
        "Screening", "Reviewer 1 (specialist)", "Reviewer 1 status", "Reviewer 1 recommendation", "Reviewer 2 (interdisciplinary)", "Reviewer 2 status", "Reviewer 2 recommendation",
        "Track recommendation", "Final decision", "Decided", "Decided by", "Revision status", "Revision due", "Final materials received", "Instructions sent", "Presentation confirmed",
        "Keywords", "Co-authors or collaborators", "Biography", "Abstract"],
      rows.map((p) => [
        p.reference, iso(p.created_at), p.name, p.email, p.organisation, p.country, label(CAPACITIES, p.capacity), p.title, label(TRACKS, p.track), p.assigned_track ? label(TRACKS, p.assigned_track) : "", label(FORMATS, p.format),
        statusLabel(SCREENING, p.screening), ...reviewCells(slot(p.reference, 1)), ...reviewCells(slot(p.reference, 2)),
        p.recommendation ? statusLabel(RECOMMENDATIONS, p.recommendation) : "", statusLabel(SUBMISSION_STATUSES, p.status), iso(p.decided_at), p.decided_by ?? "",
        p.revision_requested_at ? (p.revision_received_at ? "Received" : "Outstanding") : "", p.revision_due ?? "", p.paper_filename ? iso(p.paper_uploaded_at) : "",
        iso(p.instructions_sent_at), iso(p.confirmed_at), p.keywords, p.coauthors, p.bio, p.abstract,
      ]),
    );
  } else if (kind === "reviews") {
    // The reviewer assignment matrix, which doubles as the conflict of interest register.
    const rows = await listReviews();
    body = csv(
      ["Reviewer", "Reviewer email", "Submission ID", "Research title", "Track", "Role", "Review status", "Recommendation", "Conflict of interest", "Conflict details", "Assessment notes", "Assigned", "Assigned by", "Last updated"],
      rows.map((r) => [
        r.reviewer_name, r.reviewer_email, r.reference, r.title, label(TRACKS, r.assigned_track ?? r.track), REVIEW_SLOTS.find((s) => s.slot === r.slot)?.label ?? "",
        statusLabel(REVIEW_STATUSES, r.status), r.recommendation ? statusLabel(RECOMMENDATIONS, r.recommendation) : "", r.conflict ? "Yes" : "No", r.conflict_note, r.comments,
        iso(r.assigned_at), r.assigned_by, iso(r.updated_at),
      ]),
    );
  } else if (kind === "messages") {
    // The decision and communication tracker.
    const rows = await listMessages();
    body = csv(
      ["Submission ID", "Sent", "Stage", "To", "Subject", "Message", "Sent by"],
      rows.map((m) => [m.reference, iso(m.sent_at), statusLabel(MESSAGE_KINDS, m.kind), m.sent_to, m.subject, m.body, m.sent_by]),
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
  } else if (kind === "recruitment") {
    const { rows } = await listRecruitmentApplications(filters);
    body = csv(
      [
        "Reference",
        "Applied",
        "Status",
        "Full Name",
        "Email",
        "City & State",
        "Profession",
        "Primary Role",
        "Second Choice",
        "Weekly Hours",
        "LinkedIn / Portfolio",
        "Tools",
        "Relevant Experience",
        "Deadline Example",
        "CV / Portfolio File",
        "Decision Note",
        "Decided By",
        "Decided At",
      ],
      rows.map((a) => [
        a.reference,
        iso(a.created_at),
        statusLabel(RECRUITMENT_STATUSES, a.status),
        a.full_name,
        a.email,
        a.city_state,
        a.profession,
        a.position_slug,
        a.second_choice_slug,
        a.weekly_hours,
        a.portfolio_url,
        Array.isArray(a.tools) ? a.tools.join("; ") : "",
        a.relevant_experience,
        a.deadline_example,
        a.cv_filename,
        a.decision_note,
        a.decided_by ?? "",
        iso(a.decided_at),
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
