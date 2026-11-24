import type { Metadata } from "next";
import { PaperUpload } from "@/components/paper-upload";
import { PageIntro } from "@/components/sections";
import { CONFERENCE } from "@/lib/content";
import { hasDatabase } from "@/lib/db";
import { blobEnabled, fileSize, paperForKey } from "@/lib/papers";

export const metadata: Metadata = { title: "Upload your full paper", robots: { index: false, follow: false }, referrer: "no-referrer" };

const Email = () => (
  <a href={`mailto:${CONFERENCE.email}`} className="font-semibold break-words text-teal underline underline-offset-4">{CONFERENCE.email}</a>
);

export default async function UploadPaperPage({ params, searchParams }: PageProps<"/submit/paper/[reference]">) {
  const { reference } = await params;
  const { key } = await searchParams;
  const uploadKey = typeof key === "string" ? key : "";
  const ready = hasDatabase() && blobEnabled();
  const paper = ready ? await paperForKey(reference, uploadKey) : null;
  const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });

  return (
    <>
      <PageIntro title="Upload your full paper">
        <p>For accepted abstracts only. Send the complete paper as a single PDF.</p>
      </PageIntro>

      <section className="bg-parchment py-12 md:py-20">
        <div className="mx-auto max-w-2xl px-4">
          {!ready ? (
            <p className="text-lg leading-relaxed text-ink">
              Paper uploads are not open yet. Email your paper to <Email /> and quote your reference.
            </p>
          ) : !paper ? (
            <div className="text-lg leading-relaxed text-ink">
              <h2 className="font-display text-[1.625rem] font-bold text-teal">This link no longer works</h2>
              <p className="mt-3">
                It may have been replaced by a newer link, or the paper is no longer accepted. Write to <Email /> with your reference
                and we will send you a new one.
              </p>
            </div>
          ) : (
            <>
              <dl className="mb-6 grid gap-3 text-base">
                <div>
                  <dt className="text-ink-muted">Paper</dt>
                  <dd className="mt-0.5 font-display text-[1.375rem] leading-snug font-bold text-teal">{paper.title}</dd>
                </div>
                <div className="flex flex-wrap gap-x-8 gap-y-2">
                  <div><dt className="inline text-ink-muted">Reference </dt><dd className="inline font-semibold">{paper.reference}</dd></div>
                  <div><dt className="inline text-ink-muted">Author </dt><dd className="inline font-semibold">{paper.name}</dd></div>
                </div>
                {paper.paper_filename && paper.paper_uploaded_at && (
                  <div className="rounded-2xl bg-paper px-4 py-3">
                    <dt className="text-ink-muted">Uploaded so far</dt>
                    <dd className="mt-0.5 font-semibold break-all">
                      {paper.paper_filename} ({fileSize(paper.paper_size ?? 0)}), {dateFormat.format(paper.paper_uploaded_at)}
                    </dd>
                  </div>
                )}
              </dl>
              <PaperUpload reference={paper.reference} uploadKey={uploadKey} hasPaper={Boolean(paper.paper_filename)} />
              <p className="mt-6 text-base leading-relaxed text-ink-muted">
                Uploading again replaces the earlier file. Questions? Write to <Email />.
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
}
