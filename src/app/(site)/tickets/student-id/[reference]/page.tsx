import type { Metadata } from "next";
import { PageIntro } from "@/components/sections";
import { StudentIdUpload } from "@/components/student-id-upload";
import { CONFERENCE, STUDENT_PROOF_DAYS } from "@/lib/content";
import { hasDatabase } from "@/lib/db";
import { blobEnabled, fileSize } from "@/lib/papers";
import { ticketForProof } from "@/lib/student-proof";

export const metadata: Metadata = { title: "Upload your student ID", robots: { index: false, follow: false }, referrer: "no-referrer" };

const Email = () => (
  <a href={`mailto:${CONFERENCE.email}`} className="font-semibold break-words text-teal underline underline-offset-4">{CONFERENCE.email}</a>
);

export default async function StudentIdPage({ params, searchParams }: PageProps<"/tickets/student-id/[reference]">) {
  const { reference } = await params;
  const { key } = await searchParams;
  const uploadKey = typeof key === "string" ? key : "";
  const ready = hasDatabase() && blobEnabled();
  const ticket = ready ? await ticketForProof(reference, uploadKey) : null;
  const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
  const due = ticket?.paid_at ? new Date(ticket.paid_at.getTime() + STUDENT_PROOF_DAYS * 86_400_000) : null;

  return (
    <>
      <PageIntro title="Upload your student ID">
        <p>Student tickets are for students. Show us you are one within {STUDENT_PROOF_DAYS} days of buying, and your ticket stands.</p>
      </PageIntro>

      <section className="bg-parchment py-12 md:py-20">
        <div className="mx-auto max-w-2xl px-4">
          {!ready ? (
            <p className="text-lg leading-relaxed text-ink">
              Uploads are not open yet. Email a photo of your student ID to <Email /> and quote your ticket reference.
            </p>
          ) : !ticket ? (
            <div className="text-lg leading-relaxed text-ink">
              <h2 className="font-display text-[1.625rem] font-bold text-teal">This link does not work</h2>
              <p className="mt-3">
                Use the link in your ticket confirmation email. If it still does not work, email a photo of your student ID to <Email /> and
                quote your ticket reference.
              </p>
            </div>
          ) : (
            <>
              <dl className="mb-6 flex flex-wrap gap-x-8 gap-y-2 text-base">
                <div><dt className="inline text-ink-muted">Ticket </dt><dd className="inline font-semibold">{ticket.reference}</dd></div>
                <div><dt className="inline text-ink-muted">Name </dt><dd className="inline font-semibold">{ticket.name}</dd></div>
                {due && !ticket.proof_uploaded_at && (
                  <div><dt className="inline text-ink-muted">Due by </dt><dd className="inline font-semibold">{dateFormat.format(due)}</dd></div>
                )}
                {ticket.proof_filename && ticket.proof_uploaded_at && (
                  <div className="basis-full rounded-2xl bg-paper px-4 py-3">
                    <dt className="text-ink-muted">Uploaded so far</dt>
                    <dd className="mt-0.5 font-semibold break-all">
                      {ticket.proof_filename} ({fileSize(ticket.proof_size ?? 0)}), {dateFormat.format(ticket.proof_uploaded_at)}
                    </dd>
                  </div>
                )}
              </dl>
              {ticket.quantity > 1 && (
                <p className="mb-6 text-base leading-relaxed text-ink-muted">
                  This order admits {ticket.quantity} students. Upload one file with every student&rsquo;s ID, for example a PDF with a page for each, or
                  email them to <Email />.
                </p>
              )}
              <StudentIdUpload reference={ticket.reference} uploadKey={uploadKey} hasProof={Boolean(ticket.proof_filename)} />
              <p className="mt-6 text-base leading-relaxed text-ink-muted">
                Only the Institute&rsquo;s conference team can see this file. Uploading again replaces it. Questions? Write to <Email />.
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
}
