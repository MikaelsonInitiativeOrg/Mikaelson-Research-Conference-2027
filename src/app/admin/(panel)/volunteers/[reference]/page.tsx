import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DecisionForm } from "@/components/admin/decision-form";
import { DownloadIcon, MailIcon, PaperIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, Panel, Properties, Status, fmtDate } from "@/components/admin/ui";
import { VOLUNTEER_STATUSES, getVolunteer, statusLabel } from "@/lib/admin/data";
import { fileSize } from "@/lib/papers";
import { roleName } from "@/lib/volunteers";

export const metadata: Metadata = { title: "Volunteer" };

function Answer({ title, children }: { title: string; children: string }) {
  return (
    <div className="border-t border-ws-line pt-6">
      <h2 className="text-sm font-semibold text-ws-text">{title}</h2>
      <p className="mt-3 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap text-ws-text">{children}</p>
    </div>
  );
}

export default async function VolunteerPage({ params }: PageProps<"/admin/volunteers/[reference]">) {
  const { reference } = await params;
  const v = await getVolunteer(reference);
  if (!v) notFound();
  const mailto = `mailto:${v.email}?subject=${encodeURIComponent(`Volunteering at the conference (${v.reference})`)}`;
  const linkedin = v.linkedin && /^https?:\/\//i.test(v.linkedin) ? v.linkedin : v.linkedin ? `https://${v.linkedin}` : "";

  return (
    <>
      <PageBar
        crumbs={[{ label: "Volunteers", href: "/admin/volunteers" }, { label: v.reference }]}
        actions={<a href={mailto} className={btn("secondary")}><MailIcon /> Email applicant</a>}
      />
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
        <article className="grid min-w-0 content-start gap-6">
          <div>
            <Status tone={v.status}>{statusLabel(VOLUNTEER_STATUSES, v.status)}</Status>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.015em] text-ws-text">{v.name}</h1>
            <p className="mt-1 text-sm text-ws-muted">{roleName(v.role, v.custom_role)}, {v.location}</p>
          </div>
          <Answer title="Experience">{v.experience}</Answer>
          <Answer title="Why they want to help">{v.motivation}</Answer>
        </article>

        <aside className="grid content-start gap-4 lg:sticky lg:top-20 lg:self-start">
          <DecisionForm reference={v.reference} status={v.status} statuses={VOLUNTEER_STATUSES} kind="volunteer" />
          {v.cv_pathname && (
            <Panel title="CV">
              <div className="grid gap-3 p-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <PaperIcon className="mt-0.5 shrink-0 text-ws-muted" />
                  <div className="min-w-0">
                    <p className="font-medium break-all text-ws-text">{v.cv_filename}</p>
                    <p className="text-xs text-ws-muted">{fileSize(v.cv_size ?? 0)}</p>
                  </div>
                </div>
                <a href={`/admin/files/volunteers/${v.reference}`} className={btn("primary", "w-full")}><DownloadIcon /> Download CV</a>
              </div>
            </Panel>
          )}
          <Panel title="Details">
            <div className="p-4">
              <Properties
                rows={[
                  ["Reference", <span key="r" className="tabular-nums">{v.reference}</span>],
                  ["Email", <a key="e" href={mailto} className="text-ws-accent hover:underline hover:underline-offset-2">{v.email}</a>],
                  ["Phone", <a key="p" href={`tel:${v.phone.replace(/[^\d+]/g, "")}`} className="text-ws-accent hover:underline hover:underline-offset-2">{v.phone}</a>],
                  ["City", v.location],
                  ["Availability", v.availability],
                  ["Hours a week", String(v.hours_per_week)],
                  ["Volunteered before", v.volunteered_before ? "Yes" : "No"],
                  ["LinkedIn", linkedin ? <a key="l" href={linkedin} target="_blank" rel="noopener noreferrer" className="break-all text-ws-accent hover:underline hover:underline-offset-2">{v.linkedin}</a> : <span key="l" className="text-ws-muted">Not given</span>],
                  ["Applied", fmtDate(v.created_at)],
                  ...(v.decided_at ? [["Last decision", `${fmtDate(v.decided_at)}, ${v.decided_by}`] as [string, string]] : []),
                ]}
              />
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
