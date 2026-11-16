import type { Metadata } from "next";
import Link from "next/link";
import { ClosingCta, PageIntro, lead } from "@/components/sections";
import { Pill, Twin } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";
import { TRACKS, countWord } from "@/lib/content";

export const metadata: Metadata = {
  title: "Tracks",
  description: `The ${TRACKS.length} tracks of the conference and the kind of work each one covers.`,
};

// The first five tracks are the Institute's own research areas (see content.ts).
const INSTITUTE_AREAS = 5;

export default function TracksPage() {
  return (
    <>
      <PageIntro title={`${countWord(TRACKS.length, true)} tracks, one programme`} shape={<Twin color="var(--lagoon)" className="size-56 sm:size-72" />}>
        <p>
          Five follow the Institute&apos;s research areas. Two more give clinical and engineering work a home. Pick the
          one closest to your work; reviewers can move a submission if another suits it better.
        </p>
        <p className="mt-4 text-base text-parchment/65">The track list is provisional and may change before the programme is published.</p>
      </PageIntro>

      <section className="bg-parchment py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4">
          <nav aria-label="Tracks" className="flex flex-wrap gap-2.5">
            {TRACKS.map((track) => (
              <Link
                key={track.id}
                href={`#${track.id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-teal/20 bg-paper px-4 text-sm font-semibold text-teal transition-colors duration-150 hover:border-teal"
              >
                {track.title}
              </Link>
            ))}
          </nav>

          <div className="mt-10 grid gap-6">
            {TRACKS.map((track, n) => (
              <article
                key={track.id}
                id={track.id}
                className="grid gap-8 rounded-[2rem] bg-paper p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-11 items-center justify-center rounded-full bg-teal pt-1 font-display text-xl font-bold text-yellow"
                    >
                      {n + 1}
                    </span>
                    <Pill className={n < INSTITUTE_AREAS ? "bg-[#d7ebec] text-teal" : "bg-[#fff6c4] text-teal"}>
                      {n < INSTITUTE_AREAS ? "Institute research area" : "Added for the conference"}
                    </Pill>
                  </div>
                  <h2 className="mt-5 font-display text-[1.875rem] leading-[1.1] font-bold text-teal sm:text-[2.25rem]">{track.title}</h2>
                  <p className={`mt-3 ${lead}`}>{track.summary}</p>
                  <ButtonLink href={`/submit?track=${track.id}`} className="mt-6">
                    Submit to this track
                  </ButtonLink>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink-muted">Work it covers</h3>
                  <ul className="mt-3 border-t border-teal/15">
                    {track.topics.map((topic) => (
                      <li key={topic} className="border-b border-teal/15 py-3.5 text-[1.0625rem] text-ink">
                        {topic}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>

          <p className={`mx-auto mt-12 max-w-2xl text-center ${lead}`}>
            Work that crosses fields is welcome. Pick the closest track and say so in your abstract.
          </p>
        </div>
      </section>

      <ClosingCta from="from-parchment" />
    </>
  );
}
