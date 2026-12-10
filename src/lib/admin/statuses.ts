/** Status lists for papers, volunteers and tickets. No server code, so the browser can use them too. */

export const SUBMISSION_STATUSES = [
  { id: "received", label: "Received" },
  { id: "under_review", label: "Under review" },
  { id: "revision", label: "Revision requested" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Declined" },
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number]["id"];

/** The final decision is the Conference Director's, so it offers only these. */
export const DECISIONS = SUBMISSION_STATUSES.filter((s) => s.id !== "revision");

export const VOLUNTEER_STATUSES = [
  { id: "received", label: "Received" },
  { id: "under_review", label: "Under review" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Declined" },
] as const;

// ── The review workflow ──

/** Initial eligibility and relevance screening, done by the Programme Research Lead. */
export const SCREENING = [
  { id: "pending", label: "Not screened" },
  { id: "eligible", label: "Eligible" },
  { id: "ineligible", label: "Not eligible" },
] as const;

/** The two reviewers: a specialist from the field, and an interdisciplinary reader from outside it. */
export const REVIEW_SLOTS = [
  { slot: 1, label: "Specialist reviewer" },
  { slot: 2, label: "Interdisciplinary reviewer" },
] as const;

export const REVIEW_STATUSES = [
  { id: "pending", label: "Pending" },
  { id: "ongoing", label: "Ongoing" },
  { id: "completed", label: "Completed" },
] as const;

/** Used by reviewers, and again by the track for its consolidated recommendation. */
export const RECOMMENDATIONS = [
  { id: "accept", label: "Accept" },
  { id: "minor", label: "Accept with minor revisions" },
  { id: "major", label: "Major revisions needed" },
  { id: "decline", label: "Decline" },
] as const;

/** The stages of communication with a contributor (A to F in the workflow). */
export const MESSAGE_KINDS = [
  { id: "acknowledgement", label: "Submission acknowledgement" },
  { id: "clarification", label: "Clarification request" },
  { id: "decision", label: "Decision" },
  { id: "revision", label: "Revision request" },
  { id: "instructions", label: "Post-acceptance instructions" },
  { id: "confirmation", label: "Presentation confirmation" },
] as const;

export const RECRUITMENT_STATUSES = [
  { id: "received", label: "Received" },
  { id: "under_review", label: "Under review" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "interview", label: "Interview" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
] as const;
export type RecruitmentStatus = (typeof RECRUITMENT_STATUSES)[number]["id"];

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
