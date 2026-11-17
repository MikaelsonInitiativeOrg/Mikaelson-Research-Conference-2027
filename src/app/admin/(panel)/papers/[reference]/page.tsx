import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DecisionForm } from "@/components/admin/decision-form";
import { Badge, Detail, fmtDate } from "@/components/admin/ui";
import { SUBMISSION_STATUSES, getSubmission, statusLabel } from "@/lib/admin/data";
import { countWords } from "@/lib/store";
import { CAPACITIES, FORMATS, TRACKS } from "@/lib/content";

export const metadata: Metadata = { title: "Paper" };

const name = (list: { id: string; label?: string; title?: string }[], id: string) => {
  const item = list.find((x) => x.id === id);
  return item?.title ?? item?.label ?? id;
};

export default async function PaperPage({ params }: PageProps<"/admin/papers/[reference]">) {
  const { reference } = await params;
  const p = await getSubmission(reference);
  if (!p) notFound();

  return (
    <>
      <Link href="/admin/papers" className="text-[0.95rem] font-semibold text-lagoon underline underline-offset-4">All papers</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <h1 className="max-w-3xl font-display text-[2rem] leading-tight font-bold text-teal">{p.title}</h1>
        <Badge tone={p.status}>{statusLabel(SUBMISSION_STATUSES, p.status)}</Badge>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid gap-6">
          <Detail
            rows={[
              ["Reference", p.reference],
              ["Author", p.name],
              ["Email", <a key="e" href={`mailto:${p.email}?subject=${encodeURIComponent(`Your abstract ${p.reference}`)}`} className="text-lagoon underline underline-offset-4">{p.email}</a>],
              ["Organisation", p.organisation || "Not given"],
              ["Submitting as", name(CAPACITIES, p.capacity)],
              ["Track", name(TRACKS, p.track)],
              ["Way to present", name(FORMATS, p.format)],
              ["Submitted", fmtDate(p.created_at)],
              ...(p.decided_at ? [["Last decision", `${fmtDate(p.decided_at)} by ${p.decided_by}`] as [string, string]] : []),
            ]}
          />
          <section className="rounded-2xl border border-teal/15 bg-paper p-5 sm:p-6">
            <h2 className="flex items-baseline justify-between gap-3 font-display text-[1.375rem] font-bold text-teal">
              Abstract <span className="font-body text-sm font-normal text-ink-muted">{countWords(p.abstract)} words</span>
            </h2>
            <p className="mt-3 max-w-[70ch] text-[1.0625rem] leading-relaxed whitespace-pre-wrap text-ink">{p.abstract}</p>
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <DecisionForm reference={p.reference} status={p.status} statuses={SUBMISSION_STATUSES} />
        </aside>
      </div>
    </>
  );
}
