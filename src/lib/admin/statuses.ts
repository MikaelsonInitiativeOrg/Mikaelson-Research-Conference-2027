/** Status lists for papers, volunteers and tickets. No server code, so the browser can use them too. */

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
