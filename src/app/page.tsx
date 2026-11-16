import Link from "next/link";
import { Accordion } from "@/components/accordion";
import { Capacities } from "@/components/capacities";
import { Hero } from "@/components/hero";
import { InterestForm } from "@/components/interest-form";
import { Reveal } from "@/components/reveal";
import { ClosingCta, DatesPanel, PartnerTiers, SessionCapsules, SpeakerGrid, Steps, h2 } from "@/components/sections";
import { ArrowBadge } from "@/components/shapes";
import { TileStrip } from "@/components/tile-strip";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { CONFERENCE, FAQS, FORMATS, TRACKS } from "@/lib/content";

const more = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

export default function Home() {
  return (
    <>
      <Hero />
      <TileStrip />

      <section id="capacities" className="bg-paper py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 className={`${h2} text-teal`}>Submit in the capacity you hold</h2>
            <p className="mx-auto mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-muted">
              A surgeon, a bishop and a first-year student can study the same question and see different things. Tell us
              who you are submitting as, and your work is read with that in mind.
            </p>
          </Reveal>
          <div className="mt-10">
            <Capacities />
          </div>
        </div>
      </section>

      <section id="programme" className="bg-gradient-to-b from-paper to-[#dff3f4] pb-20 md:pb-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>What happens in the room</h2>
            <p className="mx-auto mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-ink-muted">
              Three kinds of session run through the conference. The full timetable is published once the dates are set.
            </p>
          </Reveal>

          <div className="mt-12">
            <SessionCapsules />
          </div>

          <p className="mx-auto mt-10 max-w-2xl text-center text-base text-ink-muted">
            You can present as a {FORMATS.map((f) => f.title.toLowerCase()).slice(0, -1).join(", ")} or a{" "}
            {FORMATS[FORMATS.length - 1].title.toLowerCase()}.
          </p>
          <div className="mt-8 text-center">
            <ButtonLink href="/submit" className="pr-3">
              Submit research <ArrowBadge />
            </ButtonLink>
            <p className="mt-4">
              <Link href="/programme" className={`${more} text-teal`}>
                See the full programme
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section id="dates" className="on-dark bg-teal-panel py-20 text-parchment md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className={`${h2} text-center text-parchment/80`}>Dates and venue</h2>
          </Reveal>

          <div className="mt-10">
            <DatesPanel />
          </div>

          <div className="mx-auto mt-10 max-w-xl">
            <p className="mb-5 text-center text-[1.0625rem] leading-relaxed text-parchment/80">
              Leave your email and you will hear the moment the dates, venue and registration are announced.
            </p>
            <InterestForm />
          </div>
        </div>
      </section>

      <section id="tracks" className="on-dark bg-teal py-20 text-parchment md:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
          <div>
            <h2 className={h2}>Seven tracks, one programme</h2>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-parchment/80">
              Five follow the Institute&apos;s research areas. Two more give clinical and engineering work a home. Open a
              track to see the kind of work it covers.
            </p>
            <p className="mt-4 text-base text-parchment/65">The track list is provisional until the call for research opens in full.</p>
            <Link href="/tracks" className={`${more} mt-4 text-turquoise`}>
              See every track in full
            </Link>
          </div>
          <Accordion
            tone="dark"
            wipe
            items={TRACKS.map((track) => ({
              id: track.id,
              title: track.title,
              summary: track.summary,
              content: (
                <ul className="grid gap-x-8 gap-y-2 text-base text-parchment/85 sm:grid-cols-2">
                  {track.topics.map((topic) => (
                    <li key={topic} className="flex items-baseline gap-3">
                      <span aria-hidden="true" className="h-[3px] w-4 shrink-0 -translate-y-1 bg-turquoise" />
                      {topic}
                    </li>
                  ))}
                </ul>
              ),
            }))}
          />
        </div>
      </section>

      <section id="speakers" className="bg-parchment-soft py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>Our speakers</h2>
            <p className="mx-auto mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-ink-muted">
              Speakers are being invited now. Names appear here as each one is confirmed.
            </p>
          </Reveal>

          <div className="mt-14">
            <SpeakerGrid />
          </div>

          <div className="mt-14 text-center">
            <a
              href={`mailto:${CONFERENCE.email}?subject=Speaker%20suggestion%20for%20the%202027%20conference`}
              className={buttonClass("primary", "pr-3")}
            >
              Suggest a speaker <ArrowBadge />
            </a>
            <p className="mt-4">
              <Link href="/speakers" className={`${more} text-teal`}>
                More about speakers
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section id="partners" className="bg-parchment py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>Partners</h2>
            <p className="mx-auto mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-ink-muted">
              Every place below is open. Partners are named here as they join.
            </p>
          </Reveal>

          <div className="mt-12">
            <PartnerTiers />
          </div>

          <div className="mt-10 text-center">
            <a
              href={`mailto:${CONFERENCE.email}?subject=Partnering%20with%20the%202027%20conference`}
              className={buttonClass("primary", "pr-3")}
            >
              Become a partner <ArrowBadge />
            </a>
            <p className="mt-4">
              <Link href="/partners" className={`${more} text-teal`}>
                More about partnering
              </Link>
            </p>
          </div>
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

      <section id="faq" className="bg-parchment-soft py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>Questions people ask</h2>
          </Reveal>
          <div className="mt-10">
            <Accordion
              tone="light"
              items={FAQS.map((faq, n) => ({
                id: `faq-${n}`,
                title: faq.q,
                content: <p className="max-w-2xl text-[1.0625rem] leading-relaxed text-ink-muted">{faq.a}</p>,
              }))}
            />
          </div>
        </div>
      </section>

      <ClosingCta />
    </>
  );
}
