import type { Metadata } from "next";
import { SubmissionForm } from "@/components/submission-form";
import { CAPACITIES, CONFERENCE, TRACKS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Submit research",
  description: `Send an abstract of up to ${CONFERENCE.abstractWordLimit} words to the ${CONFERENCE.name}.`,
};

export default async function SubmitPage({ searchParams }: PageProps<"/submit">) {
  const { capacity, track } = await searchParams;
  const initialCapacity = CAPACITIES.some((c) => c.id === capacity) ? (capacity as string) : "";
  const initialTrack = TRACKS.some((t) => t.id === track) ? (track as string) : "";

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-12 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16 lg:pt-16">
      <div>
        <h1 className="font-display text-[2.5rem] leading-[1.05] font-bold text-teal sm:text-[3.25rem]">Submit research</h1>
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink-muted">
          Send an abstract of up to {CONFERENCE.abstractWordLimit} words. No file is needed yet. You get a reference
          straight away and a decision by email after review.
        </p>
        <p className="mt-6 border-t border-teal/15 pt-6 text-base leading-relaxed text-ink-muted">
          Would rather send it by email? Write to{" "}
          <a href={`mailto:${CONFERENCE.email}`} className="font-semibold text-teal underline underline-offset-4">
            {CONFERENCE.email}
          </a>
          .
        </p>
      </div>
      <SubmissionForm initialCapacity={initialCapacity} initialTrack={initialTrack} />
    </div>
  );
}
