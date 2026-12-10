import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { CAPACITIES, CONFERENCE, FORMATS, TICKETS, TRACKS } from "@/lib/content";
import { db, hasDatabase } from "@/lib/db";
import { recruitmentAdminEmails } from "@/lib/admin/auth";

/**
 * Email, sent through Resend. It needs RESEND_API_KEY and EMAIL_FROM (an address on a domain
 * verified in Resend, e.g. "Research Conference 2027 <conference@mikaelsongroup.com>").
 * Replies go to the Institute. Without a key, local development writes each email to
 * .data/outbox so it can be opened in a browser; in production the email is skipped and logged.
 */

type EmailSection = {
  title: string;
  rows: [string, string][];
};

type Email = {
  to: string; subject: string; heading: string; intro: string;
  rows?: [string, string][];
  sections?: EmailSection[];
  body?: string[]; replyTo?: string;
  /** A button, e.g. a sign-in link. Shown after the intro. */
  action?: { label: string; href: string };
  kind?: string;
  reference?: string;
};

async function logEmail(email: Email, status: "sent" | "failed" | "outbox", error = "") {
  if (!hasDatabase()) return;
  try {
    const sql = await db();
    await sql`
      insert into email_log (recipient, subject, kind, reference, status, error, payload, attempts, next_retry_at)
      values (
        ${email.to},
        ${email.subject},
        ${email.kind ?? "general"},
        ${email.reference ?? ""},
        ${status},
        ${error.slice(0, 1000)},
        ${status === "failed" ? JSON.stringify(email) : null}::jsonb,
        1,
        ${status === "failed" ? sql`now() + interval '5 minutes'` : null}
      )
    `;
  } catch (err) {
    console.error("Failed to record email_log:", err);
  }
}

export const notifyAddress = () => process.env.NOTIFY_EMAIL || CONFERENCE.email;

const esc = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const label = (list: { id: string; label?: string; title?: string }[], id: string) => {
  const item = list.find((x) => x.id === id);
  return item?.title ?? item?.label ?? id;
};

function renderRowsHtml(rows: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #d6dcdc;margin:0 0 18px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #d6dcdc;color:#3f5357;font-size:14px;vertical-align:top;width:36%">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid #d6dcdc;font-size:14px;font-weight:600;color:#14262a;white-space:pre-wrap;word-break:break-word">${esc(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

function render({ heading, intro, rows = [], sections = [], body = [], action }: Email) {
  const sectionsHtml = sections
    .map(
      (section) =>
        `<h2 style="margin:22px 0 8px;font-size:13px;letter-spacing:0.06em;text-transform:uppercase;color:#0e7c88">${esc(section.title)}</h2>${renderRowsHtml(section.rows)}`,
    )
    .join("");

  const html = `<!doctype html><html><body style="margin:0;background:#e9e1d8;font-family:Inter,Arial,sans-serif;color:#14262a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9e1d8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="height:10px;background-color:#ffe665;background:repeating-linear-gradient(90deg,#ffe665 0 24px,#003e45 24px 48px,#5ce1e6 48px 72px,#0e7c88 72px 96px)"></td></tr>
<tr><td style="background:#003e45;padding:28px 28px 24px;color:#e9e1d8">
<p style="margin:0;font-size:13px;color:#5ce1e6">${esc(CONFERENCE.host)}</p>
<h1 style="margin:6px 0 0;font-size:24px;line-height:1.2;color:#ffffff">${esc(heading)}</h1></td></tr>
<tr><td style="padding:24px 28px 8px;font-size:15px;line-height:1.55">
<p style="margin:0 0 16px">${esc(intro)}</p>
${action ? `<p style="margin:0 0 20px"><a href="${esc(action.href)}" style="display:inline-block;background:#ffe665;color:#003e45;border:1px solid #003e45;border-radius:999px;padding:12px 24px;font-weight:700;text-decoration:none">${esc(action.label)}</a></p>` : ""}
${rows.length ? renderRowsHtml(rows) : ""}
${sectionsHtml}
${body.map((p) => `<p style="margin:0 0 16px">${esc(p)}</p>`).join("")}
</td></tr>
<tr><td style="padding:0 28px 28px;font-size:13px;color:#3f5357">${esc(CONFERENCE.name)}, on the theme &ldquo;${esc(CONFERENCE.theme)}&rdquo;. Reply to this email to reach the Institute.</td></tr>
</table></td></tr></table></body></html>`;

  const sectionsText = sections.flatMap((section) => [
    section.title.toUpperCase(),
    ...section.rows.map(([k, v]) => `${k}: ${v}`),
    "",
  ]);

  const text = [
    heading,
    "",
    intro,
    "",
    ...(action ? [`${action.label}: ${action.href}`, ""] : []),
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(rows.length ? [""] : []),
    ...sectionsText,
    ...body,
    "",
    `${CONFERENCE.name}, on the theme "${CONFERENCE.theme}"`,
  ].join("\n");
  return { html, text };
}

type SendOutcome = { outcome: "sent" | "failed" | "outbox"; error?: string };

async function deliverViaProvider(email: Email): Promise<SendOutcome> {
  const { html, text } = render(email);
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      const dir = path.join(process.cwd(), ".data", "outbox");
      await mkdir(dir, { recursive: true });
      const file = `${new Date().toISOString().replace(/[:.]/g, "-")}-${email.to.replace(/[^a-z0-9@.]/gi, "_")}.html`;
      await writeFile(path.join(dir, file), `<!-- To: ${esc(email.to)} | Subject: ${esc(email.subject)} -->\n${html}`);
      return { outcome: "outbox" };
    }
    const msg = "RESEND_API_KEY or EMAIL_FROM missing";
    console.warn(`Email not sent (${msg}): ${email.subject}`);
    return { outcome: "failed", error: msg };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email.to], reply_to: email.replyTo ?? CONFERENCE.email, subject: email.subject, html, text }),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      const msg = `HTTP ${response.status}: ${errText}`;
      console.error(`Email failed (${response.status}): ${email.subject}: ${errText}`);
      return { outcome: "failed", error: msg };
    }
    return { outcome: "sent" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Email error: ${email.subject}: ${msg}`);
    return { outcome: "failed", error: msg };
  }
}

async function send(email: Email): Promise<SendOutcome> {
  const res = await deliverViaProvider(email);
  await logEmail(email, res.outcome, res.error ?? "");
  return res;
}

/** Sends every email and never throws: a failed email must not undo a saved submission. */
export async function sendAll(emails: Email[]) {
  const results = await Promise.allSettled(emails.map(send));
  for (const result of results) if (result.status === "rejected") console.error("Email failed:", result.reason);
}

export type BatchEmailResult = {
  status: "sent" | "queued" | "outbox";
  sentCount: number;
  failedCount: number;
  errors: string[];
};

export async function sendAllWithStatus(emails: Email[]): Promise<BatchEmailResult> {
  const settled = await Promise.allSettled(emails.map(send));
  let sentCount = 0;
  let failedCount = 0;
  let outboxCount = 0;
  const errors: string[] = [];

  for (const item of settled) {
    if (item.status === "rejected") {
      failedCount += 1;
      errors.push(String(item.reason));
    } else if (item.value.outcome === "sent") {
      sentCount += 1;
    } else if (item.value.outcome === "outbox") {
      outboxCount += 1;
    } else {
      failedCount += 1;
      if (item.value.error) errors.push(item.value.error);
    }
  }

  const status: BatchEmailResult["status"] =
    failedCount > 0 ? "queued" : outboxCount > 0 && sentCount === 0 ? "outbox" : "sent";
  return { status, sentCount, failedCount, errors };
}

/**
 * Retries queued failed emails (atomically claiming rows with status='retrying' to prevent
 * duplicate sends across concurrent calls). Returns count of retried and succeeded emails.
 */
export async function retryFailedEmails(reference?: string): Promise<{ retried: number; sent: number }> {
  if (!hasDatabase()) return { retried: 0, sent: 0 };
  const sql = await db();
  const candidates = await sql<{ id: number; payload: Email; attempts: number; reference: string }[]>`
    update email_log
    set status = 'retrying'
    where id in (
      select id from email_log
      where status = 'failed'
        and payload is not null
        and attempts < 5
        and (${reference ?? null}::text is null or reference = ${reference ?? ""})
        and (${reference ?? null}::text is not null or next_retry_at is null or next_retry_at <= now())
      order by at asc
      limit 10
    )
    returning id, payload, attempts, reference
  `;

  let sent = 0;
  for (const row of candidates) {
    const res = await deliverViaProvider(row.payload);
    if (res.outcome === "sent" || res.outcome === "outbox") {
      sent += 1;
      await sql`
        update email_log
        set status = ${res.outcome}, error = '', payload = null, attempts = ${row.attempts + 1}, next_retry_at = null
        where id = ${row.id}
      `;
    } else {
      await sql`
        update email_log
        set status = 'failed',
            error = ${(res.error ?? "").slice(0, 1000)},
            attempts = ${row.attempts + 1},
            next_retry_at = now() + interval '15 minutes'
        where id = ${row.id}
      `;
    }
  }
  return { retried: candidates.length, sent };
}

const when = () => [
  ["Dates", CONFERENCE.dateLabel ?? "To be announced"],
  ["Venue", CONFERENCE.venue ?? "To be announced"],
] as [string, string][];

// ── Submissions ──

type Submission = { reference: string; name: string; email: string; capacity: string; organisation: string; country: string; track: string; format: string; title: string; abstract: string; keywords: string; coauthors: string; bio: string };

export function submissionEmails(s: Submission): Email[] {
  const rows: [string, string][] = [
    ["Reference", s.reference],
    ["Title", s.title],
    ["Track", label(TRACKS, s.track)],
    ["Way to present", label(FORMATS, s.format)],
    ["Submitting as", label(CAPACITIES, s.capacity)],
  ];
  return [
    {
      to: s.email,
      subject: `Abstract received: ${s.reference}`,
      heading: "Your abstract is in",
      intro: `Thank you, ${s.name}. We have received your abstract for the ${CONFERENCE.shortName}. Keep the reference below and quote it if you write to us.`,
      rows,
      body: ["Reviewers from your field read it next, with a second reader from outside it. You will hear the decision by email."],
    },
    {
      to: notifyAddress(),
      replyTo: s.email,
      subject: `New abstract ${s.reference}: ${s.title}`,
      heading: "New abstract submitted",
      intro: `${s.name} (${s.email}) sent an abstract.`,
      rows: [
        ...rows, ["Organisation", s.organisation || "Not given"], ["Country", s.country], ["Keywords", s.keywords || "Not given"],
        ["Co-authors", s.coauthors || "None given"], ["Biography", s.bio || "Not given"], ["Abstract", s.abstract],
      ],
    },
  ];
}

// ── Interest ──

export function interestEmails(email: string): Email[] {
  return [
    {
      to: email,
      subject: `You are on the list for the ${CONFERENCE.shortName}`,
      heading: "You are on the list",
      intro: "Thank you for registering your interest. We will email you as soon as the dates, venue and registration are announced.",
      rows: when(),
    },
    {
      to: notifyAddress(),
      replyTo: email,
      subject: `New interest sign-up: ${email}`,
      heading: "New interest sign-up",
      intro: `${email} asked to hear when the dates, venue and registration are announced.`,
    },
  ];
}

// ── Tickets ──

type TicketOrder = { reference: string; name: string; email: string; capacity: string; ticket: string; quantity: number; amountLabel: string };

const ticketRows = (t: TicketOrder): [string, string][] => [
  ["Reference", t.reference],
  ["Ticket", TICKETS.find((x) => x.id === t.ticket)?.title ?? t.ticket],
  ["Name on the ticket", t.name],
  ["Admits", String(t.quantity)],
  ...when(),
];

export function ticketReservedEmails(t: TicketOrder): Email[] {
  return [
    {
      to: t.email,
      subject: `Ticket reserved: ${t.reference}`,
      heading: "Your ticket is reserved",
      intro: `Thank you, ${t.name}. Your place at the ${CONFERENCE.shortName} is held. Nothing has been charged.`,
      rows: [...ticketRows(t), ["Price", t.amountLabel]],
      body: ["Ticket prices have not been announced. We will email you when they are, so you can pay and confirm your place. Keep your reference until then."],
    },
    {
      to: notifyAddress(),
      replyTo: t.email,
      subject: `Ticket reserved ${t.reference}: ${t.name} x${t.quantity}`,
      heading: "New ticket reservation",
      intro: `${t.name} (${t.email}) reserved ${t.quantity === 1 ? "a ticket" : `${t.quantity} tickets`}.`,
      rows: [...ticketRows(t), ["Attending as", t.capacity ? label(CAPACITIES, t.capacity) : "Not given"]],
    },
  ];
}

export function ticketPaidEmails(t: TicketOrder): Email[] {
  return [
    {
      to: t.email,
      subject: `Your ticket is confirmed: ${t.reference}`,
      heading: "Your ticket is confirmed",
      intro: `Thank you, ${t.name}. Your payment cleared and your place at the ${CONFERENCE.shortName} is confirmed.`,
      rows: [...ticketRows(t), ["Paid", t.amountLabel]],
      body: ["Bring this reference with you to the conference."],
    },
    {
      to: notifyAddress(),
      replyTo: t.email,
      subject: `Ticket paid ${t.reference}: ${t.name} x${t.quantity} (${t.amountLabel})`,
      heading: "Ticket paid",
      intro: `${t.name} (${t.email}) paid for ${t.quantity === 1 ? "a ticket" : `${t.quantity} tickets`}.`,
      rows: [...ticketRows(t), ["Paid", t.amountLabel], ["Attending as", t.capacity ? label(CAPACITIES, t.capacity) : "Not given"]],
    },
  ];
}

// ── Paper decisions ──

type Decided = { reference: string; name: string; email: string; title: string; track: string; format: string };

/** Sent to the author when an abstract is accepted or declined in the admin area. */
export function decisionEmail(s: Decided, decision: "accepted" | "declined", uploadUrl?: string): Email {
  const rows: [string, string][] = [
    ["Reference", s.reference],
    ["Title", s.title],
    ["Track", label(TRACKS, s.track)],
    ["Way to present", label(FORMATS, s.format)],
  ];
  if (decision === "accepted") {
    return {
      to: s.email,
      subject: `Abstract accepted: ${s.reference}`,
      heading: "Your abstract is accepted",
      intro: `Congratulations, ${s.name}. Your abstract has been accepted for the ${CONFERENCE.shortName}.`,
      rows,
      ...(uploadUrl ? { action: { label: "Upload your full paper", href: uploadUrl } } : {}),
      body: [
        ...(uploadUrl ? [`When your full paper is ready, upload it as a PDF with the button above. The link is personal to this paper, so keep it to yourself. You can upload again later to replace the file.`] : []),
        "We will write to you with your session and what to prepare. Keep your reference and quote it if you write to us.",
      ],
    };
  }
  return {
    to: s.email,
    subject: `A decision on your abstract: ${s.reference}`,
    heading: "A decision on your abstract",
    intro: `Thank you, ${s.name}, for sending your abstract to the ${CONFERENCE.shortName}. After review, we are not able to include it in this year's programme.`,
    rows,
    body: ["We know the work behind every abstract, and we are grateful you shared yours. You are still welcome to attend the conference."],
  };
}

// ── The review workflow: clarification, revision, instructions and confirmation ──
// The wording of each message is written in the admin by the Programme Research Lead; these add the
// heading, the submission's details and, where it applies, the deadline or upload button.

export type WorkflowKind = "clarification" | "revision" | "instructions" | "confirmation";

const WORKFLOW: Record<WorkflowKind, { subject: string; heading: string; intro: (name: string) => string }> = {
  clarification: { subject: "More information needed", heading: "We need a little more information", intro: (n) => `${n}, before your abstract goes further we need you to clarify something.` },
  revision: { subject: "Revisions requested", heading: "Revisions requested", intro: (n) => `${n}, the reviewers have asked for changes to your submission before a final decision is made.` },
  instructions: { subject: "Preparing your presentation", heading: "Preparing your presentation", intro: (n) => `${n}, here is what to prepare for your accepted submission.` },
  confirmation: { subject: "Your presentation is confirmed", heading: "Your presentation is confirmed", intro: (n) => `${n}, your participation in the ${CONFERENCE.shortName} is confirmed.` },
};

export function workflowEmail(kind: WorkflowKind, s: Decided, message: string, extra: { due?: string; uploadUrl?: string } = {}): Email {
  const w = WORKFLOW[kind];
  const rows: [string, string][] = [["Reference", s.reference], ["Title", s.title], ["Track", label(TRACKS, s.track)], ["Way to present", label(FORMATS, s.format)]];
  if (extra.due) rows.push(["Send it by", extra.due]);
  return {
    to: s.email,
    subject: `${w.subject}: ${s.reference}`,
    heading: w.heading,
    intro: w.intro(s.name),
    ...(extra.uploadUrl ? { action: { label: kind === "revision" ? "Upload your revised paper" : "Upload your paper", href: extra.uploadUrl } } : {}),
    rows,
    body: [...message.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean), "Reply to this email if you have any questions, and quote your reference."],
  };
}

// ── Admin sign-in ──

export function signInEmail(to: string, href: string): Email {
  return {
    to,
    subject: `Sign in to the ${CONFERENCE.shortName} admin`,
    heading: "Sign in to the admin",
    intro: "Use the button below to sign in. The link works once and expires in 15 minutes.",
    action: { label: "Sign in", href },
    body: ["If you did not ask to sign in, ignore this email. Nobody can sign in without the link."],
  };
}

/** Sent again from the admin when an author needs a fresh upload link. */
export function uploadLinkEmail(s: Decided, uploadUrl: string): Email {
  return {
    to: s.email,
    subject: `Upload your full paper: ${s.reference}`,
    heading: "Upload your full paper",
    intro: `${s.name}, here is a new link to upload the full paper for your accepted abstract. Any earlier link no longer works.`,
    rows: [["Reference", s.reference], ["Title", s.title]],
    action: { label: "Upload your full paper", href: uploadUrl },
    body: ["Upload it as a PDF. You can upload again later to replace the file."],
  };
}

// ── Full papers ──

type Uploaded = { reference: string; name: string; email: string; title: string; filename: string; size: string; replaced: boolean };

export function paperUploadedEmails(p: Uploaded): Email[] {
  const rows: [string, string][] = [["Reference", p.reference], ["Title", p.title], ["File", p.filename], ["Size", p.size]];
  return [
    {
      to: p.email,
      subject: `Full paper received: ${p.reference}`,
      heading: "Your full paper is in",
      intro: `Thank you, ${p.name}. We have received ${p.replaced ? "the new version of " : ""}your full paper for the ${CONFERENCE.shortName}.`,
      rows,
      body: ["To replace it, use the same upload link again."],
    },
    {
      to: notifyAddress(),
      replyTo: p.email,
      subject: `Full paper ${p.replaced ? "replaced" : "uploaded"} ${p.reference}: ${p.title}`,
      heading: p.replaced ? "Full paper replaced" : "Full paper uploaded",
      intro: `${p.name} (${p.email}) ${p.replaced ? "uploaded a new version of" : "uploaded"} their full paper. Download it from the admin.`,
      rows,
    },
  ];
}

// ── Volunteers ──

type Volunteer = {
  reference: string; name: string; email: string; phone: string; location: string; roleLabel: string;
  availability: string; hoursPerWeek: number; volunteeredBefore: boolean; experience: string; linkedin: string; motivation: string; cv: string;
};

export function volunteerEmails(v: Volunteer): Email[] {
  const rows: [string, string][] = [["Reference", v.reference], ["Area", v.roleLabel], ["Availability", v.availability], ["Hours a week", String(v.hoursPerWeek)]];
  return [
    {
      to: v.email,
      subject: `Volunteer application received: ${v.reference}`,
      heading: "Thank you for offering to help",
      intro: `Thank you, ${v.name}. We have received your application to volunteer at the ${CONFERENCE.shortName}. We will email you once it has been reviewed.`,
      rows,
      body: ["Volunteering is unpaid. Keep your reference and quote it if you write to us."],
    },
    {
      to: notifyAddress(),
      replyTo: v.email,
      subject: `New volunteer ${v.reference}: ${v.name} (${v.roleLabel})`,
      heading: "New volunteer application",
      intro: `${v.name} (${v.email}) applied to volunteer.`,
      rows: [
        ...rows,
        ["Phone", v.phone],
        ["City", v.location],
        ["Volunteered before", v.volunteeredBefore ? "Yes" : "No"],
        ["LinkedIn", v.linkedin || "Not given"],
        ["CV", v.cv],
        ["Experience", v.experience],
        ["Why they want to help", v.motivation],
      ],
    },
  ];
}

// ── Organising Team Recruitment ──

export type RecruitmentApplicationEmailInput = {
  reference: string;
  submittedAt: string;
  fullName: string;
  email: string;
  cityState: string;
  profession: string;
  portfolioUrl: string;
  primaryRoleTitle: string;
  secondChoiceTitle: string;
  weeklyHours: string;
  relevantExperience: string;
  deadlineExample: string;
  tools: string[];
  expectationsConfirmed: string[];
  ndpaConsent: string;
  cvFilename: string;
  cvAccessUrl?: string;
  adminUrl: string;
};

export function recruitmentAdminRecipients(): string[] {
  return Array.from(
    new Set(
      [
        process.env.ASSISTANT_DIRECTOR_EMAIL || CONFERENCE.assistantDirectorEmail,
        notifyAddress(),
        ...recruitmentAdminEmails(),
      ]
        .filter((v): v is string => Boolean(v && v.trim()))
        .map((v) => v.trim().toLowerCase()),
    ),
  );
}

export function recruitmentApplicationEmails(app: RecruitmentApplicationEmailInput): Email[] {
  const applicantRows: [string, string][] = [
    ["Reference", app.reference],
    ["Primary role", app.primaryRoleTitle],
    ["Second choice", app.secondChoiceTitle || "No second choice"],
    ["Weekly commitment", app.weeklyHours],
  ];

  const directorSections: EmailSection[] = [
    {
      title: "Section 1: Applicant Information",
      rows: [
        ["Full Name", app.fullName],
        ["Email Address", app.email],
        ["City & State", app.cityState || "Not provided"],
        ["Status / Profession", app.profession],
        ["Portfolio / LinkedIn URL", app.portfolioUrl || "Not provided"],
      ],
    },
    {
      title: "Section 2: Position & Commitment",
      rows: [
        ["Primary Role Applied For", app.primaryRoleTitle],
        ["Second-Choice Role", app.secondChoiceTitle || "No second choice"],
        ["Weekly Commitment", app.weeklyHours],
      ],
    },
    {
      title: "Section 3: Experience & Tools",
      rows: [
        ["Relevant Experience", app.relevantExperience],
        ["Deadline-Driven Project Example", app.deadlineExample],
        ["Selected Tools", app.tools.length ? app.tools.join(", ") : "None listed"],
      ],
    },
    {
      title: "Section 4: Expectations & Consent",
      rows: [
        [
          "Expectations Confirmation",
          app.expectationsConfirmed.length
            ? app.expectationsConfirmed.join("\n• ")
            : "Confirmed",
        ],
        ["NDPA Consent", app.ndpaConsent],
      ],
    },
    {
      title: "Section 5: Supporting Documents",
      rows: [
        ["CV / Portfolio Filename", app.cvFilename || "Not uploaded"],
        [
          "Secure CV Access Link",
          app.cvAccessUrl || "No supporting document uploaded",
        ],
      ],
    },
    {
      title: "Section 6: Application Metadata",
      rows: [
        ["Application Reference", app.reference],
        ["Submission Date & Time", app.submittedAt],
      ],
    },
  ];

  const adminRecipients = recruitmentAdminRecipients();

  const emails: Email[] = [
    {
      to: app.email,
      kind: "recruitment_acknowledgement",
      reference: app.reference,
      subject: `Application Received | ${CONFERENCE.name}`,
      heading: "Application received",
      intro: `Thank you, ${app.fullName}. We have received your application for the ${app.primaryRoleTitle} position on the ${CONFERENCE.shortName} Organising Team.`,
      rows: applicantRows,
      body: [
        "Our recruitment team will review your application and contact shortlisted candidates by email.",
        `Please save your application reference number (${app.reference}) and quote it in any correspondence. You can reach us at ${CONFERENCE.email} if you have any questions.`,
      ],
    },
  ];

  for (const recipient of adminRecipients) {
    emails.push({
      to: recipient,
      replyTo: app.email,
      kind: "recruitment_admin_notice",
      reference: app.reference,
      subject: `New Recruitment Application | ${app.primaryRoleTitle} | ${app.fullName}`,
      heading: `New application: ${app.primaryRoleTitle}`,
      intro: `${app.fullName} (${app.email}) has submitted a complete application for ${app.primaryRoleTitle}. Review the full responses below or open the application in the admin dashboard.`,
      sections: directorSections,
      action: { label: "Open in Admin Dashboard", href: app.adminUrl },
    });
  }

  return emails;
}
