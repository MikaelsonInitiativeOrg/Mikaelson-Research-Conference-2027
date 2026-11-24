import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DecisionForm } from "@/components/admin/decision-form";
import { FullPaper } from "@/components/admin/full-paper";
import { MailIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";
import { PageBar, Panel, Properties, Status, fmtDate } from "@/components/admin/ui";
import { SUBMISSION_STATUSES, getSubmission, statusLabel } from "@/lib/admin/data";
import { CAPACITIES, FORMATS, TRACKS } from "@/lib/content";
import { blobEnabled, fileSize } from "@/lib/papers";
import { countWords } from "@/lib/store";

export const metadata: Metadata = { title: "Paper" };

const name = (list: { id: string; label?: string; title?: string }[], id: string) => {
  const item = list.find((x) => x.id === id);
  return item?.title ?? item?.label ?? id;
};

export default async function PaperPage({ params }: PageProps<"/admin/papers/[reference]">) {
  const { reference } = await params;
  const p = await getSubmission(reference);
  if (!p) notFound();
  const mailto = `mailto:${p.email}?subject=${encodeURIComponent(`Your abstract ${p.reference}`)}`;

  return (
    <>
      <PageBar
        crumbs={[{ label: "Papers", href: "/admin/papers" }, { label: p.reference }]}
        actions={<a href={mailto} className={btn("secondary")}><MailIcon /> Email author</a>}
      />
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ws-muted">
            <Status tone={p.status}>{statusLabel(SUBMISSION_STATUSES, p.status)}</Status>
            <span>{name(TRACKS, p.track)}</span>
          </div>
          <h1 className="mt-3 text-2xl leading-snug font-semibold tracking-[-0.015em] text-pretty text-ws-text">{p.title}</h1>
          <p className="mt-1.5 text-sm text-ws-muted">{p.name}{p.organisation && `, ${p.organisation}`}</p>

          <div className="mt-8 border-t border-ws-line pt-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-ws-text">Abstract</h2>
              <span className="text-xs tabular-nums text-ws-muted">{countWords(p.abstract)} words</span>
            </div>
            <p className="mt-3 max-w-[68ch] text-[15px] leading-7 whitespace-pre-wrap text-ws-text">{p.abstract}</p>
          </div>
        </article>

        <aside className="grid content-start gap-4 lg:sticky lg:top-20 lg:self-start">
          <DecisionForm reference={p.reference} status={p.status} statuses={SUBMISSION_STATUSES} />
          <FullPaper
            reference={p.reference}
            accepted={p.status === "accepted"}
            uploadsOn={blobEnabled()}
            paper={p.paper_pathname && p.paper_filename && p.paper_uploaded_at ? { filename: p.paper_filename, size: fileSize(p.paper_size ?? 0), uploaded: fmtDate(p.paper_uploaded_at) } : null}
          />
          <Panel title="Details">
            <div className="p-4">
              <Properties
                rows={[
                  ["Reference", <span key="r" className="tabular-nums">{p.reference}</span>],
                  ["Author", p.name],
                  ["Email", <a key="e" href={mailto} className="text-ws-accent hover:underline hover:underline-offset-2">{p.email}</a>],
                  ["Organisation", p.organisation || <span key="o" className="text-ws-muted">Not given</span>],
                  ["Submitting as", name(CAPACITIES, p.capacity)],
                  ["Track", name(TRACKS, p.track)],
                  ["Format", name(FORMATS, p.format)],
                  ["Submitted", fmtDate(p.created_at)],
                  ...(p.decided_at ? [["Last decision", `${fmtDate(p.decided_at)}, ${p.decided_by}`] as [string, string]] : []),
                ]}
              />
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
