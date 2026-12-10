"use client";

import { useState, type ReactNode } from "react";
import {
  createRecruitmentPosition,
  decideRecruitmentApplication,
  updateRecruitmentPosition,
  type PositionInput,
} from "@/app/admin/actions";
import { DownloadIcon, MailIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import type { Workspace as Data } from "@/lib/admin/data";
import { RECRUITMENT_STATUSES, statusLabel } from "@/lib/admin/statuses";
import { isDiscontinuedPosition } from "@/lib/recruitment/positions";

type RecruitmentApp = Data["recruitment"][number];
type PositionAdmin = Data["positions"][number];

const DOTS: Record<string, string> = {
  received: "#a1a1aa",
  under_review: "#2e90fa",
  shortlisted: "#7a5af8",
  interview: "#f79009",
  accepted: "#12b76a",
  rejected: "#f04438",
  open: "#12b76a",
  closed: "#a1a1aa",
};

const TZ = "Africa/Lagos";
const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});
const fmt = (d: string | null) => (d ? longDate.format(new Date(d)) : "");
const fileSize = (b: number) =>
  b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

function Dot({ status }: { status: string }) {
  return (
    <span
      className="inline-block size-2 shrink-0 rounded-full"
      style={{ background: DOTS[status] ?? "#a1a1aa" }}
      aria-hidden="true"
    />
  );
}

function Props({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-y-2.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-baseline gap-3">
          <dt className="text-ws-muted">{k}</dt>
          <dd className="min-w-0 break-words text-ws-text">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RecruitmentApplicationPane({
  app,
  positions,
  back,
  onUpdated,
  say,
}: {
  app?: RecruitmentApp;
  positions: PositionAdmin[];
  back: () => void;
  onUpdated: (reference: string, patch: Partial<RecruitmentApp>) => void;
  say: (text: string, bad?: boolean) => void;
}) {
  const [note, setNote] = useState(app?.decision_note ?? "");
  const [saving, setSaving] = useState(false);

  if (!app) {
    return (
      <div className="hidden flex-1 place-items-center text-sm text-ws-muted md:grid">
        Pick an application from the list to review it.
      </div>
    );
  }

  const positionTitle = (slug: string) => {
    if (slug === "none") return "No second choice";
    const title = positions.find((p) => p.slug === slug)?.title ?? slug;
    return isDiscontinuedPosition(slug) ? `${title} (Discontinued)` : title;
  };

  const mailto = `mailto:${app.email}?subject=${encodeURIComponent(
    `MIAS 2027 Organising Team Application (${app.reference})`,
  )}`;

  async function saveDecision(nextStatus: string) {
    if (!app) return;
    setSaving(true);
    try {
      const res = await decideRecruitmentApplication(app.reference, nextStatus, note);
      if (!res.ok) {
        say(res.error ?? "Could not save status.", true);
        return;
      }
      onUpdated(app.reference, {
        status: res.status,
        decided_at: res.decided_at,
        decided_by: res.decided_by,
        decision_note: res.decision_note,
      });
      say("Status saved.");
    } catch {
      say("Could not save status.", true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ws-line px-4 py-2.5 md:px-6">
        <div className="flex items-center gap-2">
          <button onClick={back} className={btn("ghost", "h-8 px-2 md:hidden")}>
            ← Back
          </button>
          <span className="font-mono text-xs text-ws-muted">{app.reference}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="rec-status" className="sr-only">
            Application status
          </label>
          <select
            id="rec-status"
            value={app.status}
            disabled={saving}
            onChange={(e) => saveDecision(e.target.value)}
            className="h-8 rounded-md border border-ws-line bg-ws-bg px-2 text-xs font-medium text-ws-text outline-none focus:border-ws-accent"
          >
            {RECRUITMENT_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <a href={mailto} className={btn("secondary", "h-8")}>
            <MailIcon /> Email
          </a>
        </div>
      </header>

      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        <p className="flex items-center gap-1.5 text-xs text-ws-muted">
          <Dot status={app.status} /> {statusLabel(RECRUITMENT_STATUSES, app.status)}
          {app.decided_by && ` · Updated by ${app.decided_by}`}
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.015em]">{app.full_name}</h2>
        <p className="mt-1 text-sm text-ws-muted">
          Primary role: <strong className="text-ws-text">{positionTitle(app.position_slug)}</strong>
          {app.second_choice_slug !== "none" &&
            ` · Second choice: ${positionTitle(app.second_choice_slug)}`}
        </p>

        <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="grid content-start gap-8">
            <section>
              <h3 className="text-sm font-semibold">Relevant experience</h3>
              <p className="mt-2 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">
                {app.relevant_experience}
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold">
                Deadline-driven project &amp; obstacle example
              </h3>
              <p className="mt-2 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap">
                {app.deadline_example}
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold">Independent tools</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {(Array.isArray(app.tools) ? app.tools : []).map((tool) => (
                  <li
                    key={tool}
                    className="rounded-md border border-ws-line bg-ws-bg px-2.5 py-1 text-xs text-ws-text"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-ws-line p-4">
              <h3 className="text-sm font-semibold">Internal review note</h3>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add interview notes or reviewer comments..."
                className="mt-2 w-full rounded-md border border-ws-line bg-ws-bg p-2.5 text-sm outline-none focus:border-ws-accent"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveDecision(app.status)}
                  className={btn("secondary", "h-8 px-3 text-xs")}
                >
                  {saving ? "Saving..." : "Save note"}
                </button>
              </div>
            </section>
          </div>

          <aside className="grid content-start gap-6">
            <Props
              rows={[
                [
                  "Email",
                  <a key="e" href={mailto} className="text-ws-accent hover:underline">
                    {app.email}
                  </a>,
                ],
                ["City & State", app.city_state || "Not provided"],
                ["Profession", app.profession],
                ["Weekly hours", app.weekly_hours],
                [
                  "LinkedIn / Portfolio",
                  app.portfolio_url ? (
                    <a
                      key="p"
                      href={app.portfolio_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-ws-accent hover:underline"
                    >
                      {app.portfolio_url}
                    </a>
                  ) : (
                    "Not provided"
                  ),
                ],
                ["NDPA consent", app.ndpa_consent ? "Granted" : "No"],
                [
                  "Notifications",
                  app.notification_status === "sent"
                    ? "Delivered"
                    : app.notification_status === "queued"
                      ? `Queued for retry${app.notification_error ? ` (${app.notification_error})` : ""}`
                      : app.notification_status === "outbox"
                        ? "Local outbox"
                        : app.notification_status || "Pending",
                ],
                ["Applied", fmt(app.created_at)],
              ]}
            />

            {app.cv_url && (
              <section className="rounded-lg border border-ws-line p-4">
                <h3 className="text-sm font-semibold">CV / Portfolio</h3>
                <p className="mt-2 text-sm break-all">{app.cv_filename || "Document"}</p>
                {app.cv_size > 0 && (
                  <p className="text-xs text-ws-muted">{fileSize(app.cv_size)}</p>
                )}
                <a
                  href={`/admin/files/recruitment/${app.reference}`}
                  className={btn("primary", "mt-3 w-full")}
                >
                  <DownloadIcon /> Download file
                </a>
              </section>
            )}
          </aside>
        </div>
      </article>
    </>
  );
}

export function PositionsPane({
  position,
  creating,
  back,
  onCancelCreate,
  onSaved,
  say,
}: {
  position?: PositionAdmin;
  creating: boolean;
  back: () => void;
  onCancelCreate: () => void;
  onSaved: () => void;
  say: (text: string, bad?: boolean) => void;
}) {
  const [slug, setSlug] = useState(creating ? "" : position?.slug ?? "");
  const [title, setTitle] = useState(creating ? "" : position?.title ?? "");
  const [department, setDepartment] = useState(creating ? "" : position?.department ?? "");
  const [reportsTo, setReportsTo] = useState(creating ? "" : position?.reports_to ?? "");
  const [shortDesc, setShortDesc] = useState(
    creating ? "" : position?.short_description ?? "",
  );
  const [summary, setSummary] = useState(creating ? "" : position?.summary ?? "");
  const [responsibilities, setResponsibilities] = useState(
    creating ? "" : (position?.responsibilities ?? []).join("\n"),
  );
  const [qualifications, setQualifications] = useState(
    creating ? "" : (position?.qualifications ?? []).join("\n"),
  );
  const [deadline, setDeadline] = useState(
    creating ? "2026-12-11" : position?.deadline ?? "2026-12-11",
  );
  const [status, setStatus] = useState<"open" | "closed">(
    creating ? "open" : position?.status ?? "open",
  );
  const [published, setPublished] = useState(creating ? true : position?.published ?? true);
  const [saving, setSaving] = useState(false);

  if (!creating && !position) {
    return (
      <div className="hidden flex-1 place-items-center text-sm text-ws-muted md:grid">
        Select a position to edit or click New Position.
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload: PositionInput = {
      slug: slug.trim() || undefined,
      title,
      department,
      reports_to: reportsTo,
      short_description: shortDesc,
      summary,
      responsibilities: responsibilities.split("\n"),
      qualifications: qualifications.split("\n"),
      deadline,
      status,
      published,
    };
    try {
      const res = creating
        ? await createRecruitmentPosition(payload)
        : await updateRecruitmentPosition(position!.slug, payload);
      if (!res.ok) {
        say(res.error ?? "Could not save position.", true);
        return;
      }
      say(creating ? "Position created." : "Position updated.");
      if (creating) onCancelCreate();
      onSaved();
    } catch {
      say("Could not save position.", true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between gap-2 border-b border-ws-line px-4 py-2.5 md:px-6">
        <div className="flex items-center gap-2">
          <button onClick={back} className={btn("ghost", "h-8 px-2 md:hidden")}>
            ← Back
          </button>
          <span className="text-xs font-medium text-ws-muted">
            {creating ? "New Organising Team Position" : `Editing: ${position?.slug}`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!creating && position && (
            <span className="text-xs text-ws-muted">
              {position.application_count} applications
            </span>
          )}
          {creating && (
            <button
              type="button"
              onClick={onCancelCreate}
              className={btn("ghost", "h-8 px-2 text-xs")}
            >
              Cancel
            </button>
          )}
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8"
      >
        <div className="max-w-2xl space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ws-muted">Position title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ws-muted">Department</label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-ws-muted">Reports to</label>
              <input
                type="text"
                value={reportsTo}
                onChange={(e) => setReportsTo(e.target.value)}
                className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ws-muted">Deadline</label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ws-muted">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "open" | "closed")}
                className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
              >
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          {creating && (
            <div>
              <label className="block text-xs font-medium text-ws-muted">
                URL Slug (optional, auto-generated from title)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. partnerships-lead"
                className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-ws-muted">
              Short description (shown on /recruitment cards)
            </label>
            <textarea
              rows={2}
              required
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ws-muted">
              Full role summary
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ws-muted">
              Key responsibilities (one per line)
            </label>
            <textarea
              rows={5}
              value={responsibilities}
              onChange={(e) => setResponsibilities(e.target.value)}
              className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ws-muted">
              Required qualifications / Ideal profile (one per line)
            </label>
            <textarea
              rows={4}
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              className="mt-1 w-full rounded-md border border-ws-line bg-ws-bg px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="size-4"
            />
            <span>Published on public recruitment page</span>
          </label>

          <div className="pt-2">
            <button type="submit" disabled={saving} className={btn("primary", "h-10 px-5")}>
              {saving ? "Saving..." : creating ? "Create Position" : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
