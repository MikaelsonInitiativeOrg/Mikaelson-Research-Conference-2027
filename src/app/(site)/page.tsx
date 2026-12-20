import Link from "next/link";
import { Accordion } from "@/components/accordion";
import { Capacities } from "@/components/capacities";
import { Hero } from "@/components/hero";
import { InterestForm } from "@/components/interest-form";
import { Reveal } from "@/components/reveal";
import { ClosingCta, DatesPanel, Steps, h2 } from "@/components/sections";
import { TileStrip } from "@/components/tile-strip";
import { FAQS } from "@/lib/content";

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
              <Link href="/tickets" className="font-semibold text-yellow underline underline-offset-4">Tickets are on sale now.</Link> Leave your email and you will hear the moment the venue and speakers are announced.
            </p>
            <InterestForm />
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
