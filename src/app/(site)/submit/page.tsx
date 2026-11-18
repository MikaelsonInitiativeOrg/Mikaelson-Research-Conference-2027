import type { Metadata } from "next";
import { Motif } from "@/components/pattern";
import { PageIntro } from "@/components/sections";
import { SubmissionForm } from "@/components/submission-form";
import { CAPACITIES, CONFERENCE, TRACKS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Submit research",
  description: `Send an abstract of up to ${CONFERENCE.abstractWordLimit} words to the ${CONFERENCE.name}.`,
};

const KNOW = [
  { title: `${CONFERENCE.abstractWordLimit} words at most`, body: "Your question, what you did and what you found. No file is needed yet." },
  { title: "A reference straight away", body: "You get it the moment the abstract is sent. Quote it if you write to us." },
  { title: "A decision by email", body: "Reviewers from your field read it, with a second reader from outside it." },
];

export default async function SubmitPage({ searchParams }: PageProps<"/submit">) {
  const { capacity, track } = await searchParams;
  const initialCapacity = CAPACITIES.some((c) => c.id === capacity) ? (capacity as string) : "";
  const initialTrack = TRACKS.some((t) => t.id === track) ? (track as string) : "";

  return (
    <>
      <PageIntro title="Submit research">
        <p>
          This year&rsquo;s theme is <strong className="font-semibold text-parchment">{CONFERENCE.theme}</strong>. Send an abstract and tell
          us who you are submitting as. It takes a few minutes and costs nothing.
        </p>
      </PageIntro>

      <section className="bg-parchment py-12 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-14">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="font-display text-[1.625rem] leading-tight font-bold text-teal">Before you start</h2>
            <ul className="mt-5 grid gap-5">
              {KNOW.map((item, n) => (
                <li key={item.title} className="flex gap-4">
                  <Motif n={n * 2} className="mt-0.5 size-11 shrink-0 rounded-xl" />
                  <div>
                    <h3 className="text-[1.0625rem] font-semibold text-teal">{item.title}</h3>
                    <p className="mt-0.5 text-base leading-relaxed text-ink-muted">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-8 border-t border-teal/15 pt-6 text-base leading-relaxed text-ink-muted">
              Would rather send it by email? Write to{" "}
              <a href={`mailto:${CONFERENCE.email}`} className="font-semibold break-words text-teal underline underline-offset-4">
                {CONFERENCE.email}
              </a>
              .
            </p>
          </aside>

          <SubmissionForm initialCapacity={initialCapacity} initialTrack={initialTrack} />
        </div>
      </section>
    </>
  );
}
