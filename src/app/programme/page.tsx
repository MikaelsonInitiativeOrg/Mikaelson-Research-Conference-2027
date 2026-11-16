import type { Metadata } from "next";
import { InterestForm } from "@/components/interest-form";
import { Reveal } from "@/components/reveal";
import { ClosingCta, DatesPanel, PageIntro, SessionCapsules, Steps, h2, lead } from "@/components/sections";
import { ArrowBadge, Clover } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";
import { FORMATS, PROGRAMME, countWord } from "@/lib/content";

export const metadata: Metadata = {
  title: "Programme",
  description: `The kinds of session at the conference, the ${countWord(FORMATS.length)} ways to present, and how an abstract reaches the room.`,
};

export default function ProgrammePage() {
  return (
    <>
      <PageIntro title="Programme" shape={<Clover color="var(--lagoon)" className="size-56 sm:size-72" />}>
        <p>
          {countWord(PROGRAMME.length, true)} kinds of session run through the conference, and there are {FORMATS.length} ways to present in them.
          The full timetable is published once the dates are set.
        </p>
      </PageIntro>

      <section className="bg-gradient-to-b from-paper to-[#dff3f4] py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>What happens in the room</h2>
            <p className={`mx-auto mt-4 max-w-xl ${lead}`}>
              Papers are heard by track, posters fill an open hall, and panels bring the whole room together.
            </p>
          </Reveal>
          <div className="mt-12">
            <SessionCapsules />
          </div>
        </div>
      </section>

      <section id="formats" className="bg-parchment-soft py-20 md:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
          <div>
            <h2 className={`${h2} text-teal`}>{countWord(FORMATS.length, true)} ways to present</h2>
            <p className={`mt-4 ${lead}`}>
              Choose one when you send your abstract. Reviewers may suggest another if it suits the work better.
            </p>
            <ButtonLink href="/submit" className="mt-7 pr-3">
              Submit research <ArrowBadge />
            </ButtonLink>
          </div>
          <ol className="border-t border-teal/15">
            {FORMATS.map((format, n) => (
              <li key={format.id} className="flex gap-5 border-b border-teal/15 py-6">
                <span
                  aria-hidden="true"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-teal pt-1 font-display text-xl font-bold text-yellow"
                >
                  {n + 1}
                </span>
                <div>
                  <h3 className="font-display text-[1.5rem] leading-tight font-semibold text-teal">{format.title}</h3>
                  <p className={`mt-1 ${lead}`}>{format.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="process" className="bg-paper py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>From abstract to the room</h2>
          </Reveal>
          <div className="mt-12">
            <Steps />
          </div>
        </div>
      </section>

      <section id="timetable" className="on-dark bg-teal-panel py-20 text-parchment md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className={`${h2} text-center text-parchment/80`}>Timetable</h2>
          </Reveal>
          <div className="mt-10">
            <DatesPanel />
          </div>
          <div className="mx-auto mt-10 max-w-xl">
            <p className="mb-5 text-center text-[1.0625rem] leading-relaxed text-parchment/80">
              Leave your email and you will hear the moment the dates, venue and timetable are announced.
            </p>
            <InterestForm />
          </div>
        </div>
      </section>

      <ClosingCta from="from-paper" />
    </>
  );
}
