import type { Metadata } from "next";
import { ClosingCta, PageIntro, SpeakerGrid, h2, lead } from "@/components/sections";
import { ArrowBadge, Burst } from "@/components/shapes";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { CONFERENCE, SPEAKER_SLOTS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Speakers",
  description: "Speakers are being invited now. Names appear here as each one is confirmed.",
};

export default function SpeakersPage() {
  return (
    <>
      <PageIntro title="Our speakers" shape={<Burst color="var(--lagoon)" className="sticker size-56 sm:size-72" />}>
        <p>
          Speakers are being invited now. There are {SPEAKER_SLOTS.length} places to fill, and a name appears here only
          once that speaker has confirmed.
        </p>
      </PageIntro>

      <section className="bg-parchment-soft py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4">
          <SpeakerGrid />
        </div>
      </section>

      <section className="bg-parchment py-20 md:py-28">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 md:grid-cols-2">
          <div className="rounded-[2rem] bg-paper p-8 sm:p-10">
            <h2 className={`${h2} text-teal`}>Suggest a speaker</h2>
            <p className={`mt-4 ${lead}`}>
              Know someone the room should hear? Email us their name, what they work on and why. You can put yourself
              forward too.
            </p>
            <a
              href={`mailto:${CONFERENCE.email}?subject=Speaker%20suggestion%20for%20the%202027%20conference`}
              className={buttonClass("primary", "mt-7 pr-3")}
            >
              Suggest a speaker <ArrowBadge />
            </a>
          </div>
          <div className="on-dark rounded-[2rem] bg-teal p-8 text-parchment sm:p-10">
            <h2 className={h2}>Hear who is confirmed</h2>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-parchment/85">
              Register your interest and we will email you as speakers, dates and the venue are announced.
            </p>
            <ButtonLink href="/#dates" variant="highlight" className="mt-7">
              Register interest
            </ButtonLink>
          </div>
        </div>
      </section>

      <ClosingCta from="from-parchment" />
    </>
  );
}
