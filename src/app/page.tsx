import { Accordion } from "@/components/accordion";
import { Capacities } from "@/components/capacities";
import { Countdown } from "@/components/countdown";
import { Hero } from "@/components/hero";
import { InterestForm } from "@/components/interest-form";
import { Reveal } from "@/components/reveal";
import { ArrowBadge, Burst, Clover, Pill, Twin } from "@/components/shapes";
import { TileStrip } from "@/components/tile-strip";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { CONFERENCE, FAQS, FORMATS, PARTNER_TIERS, PROGRAMME, SPEAKER_SLOTS, STEPS, TRACKS } from "@/lib/content";

const h2 = "font-display text-[2.25rem] leading-[1.08] font-bold sm:text-[3rem]";

const CAPSULE = {
  lagoon: { ring: "border-lagoon", fill: "bg-[#d7ebec]", label: "bg-lagoon text-paper", shape: <Clover color="var(--lagoon)" className="size-28" /> },
  teal: { ring: "border-teal", fill: "bg-parchment", label: "bg-teal text-parchment", shape: <Twin color="var(--teal)" className="size-28" /> },
  yellow: { ring: "border-[#d9b800]", fill: "bg-[#fff6c4]", label: "bg-yellow text-teal", shape: <Burst color="#f2cf1d" className="size-28" /> },
} as const;

const BLOBS = ["blob-a", "blob-b", "blob-c", "blob-d", "blob-b", "blob-a"];
const BLOB_TONES = ["bg-[#d7ebec]", "bg-[#fff6c4]", "bg-parchment", "bg-parchment", "bg-[#d7ebec]", "bg-[#fff6c4]"];
const STICKERS = [
  <Twin key="s" color="var(--yellow)" className="size-11" />,
  <Clover key="s" color="var(--lagoon)" className="size-11" />,
  <Burst key="s" color="var(--turquoise)" className="size-11" />,
];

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

          <div className="mt-12 grid gap-8 sm:grid-cols-3 sm:gap-6 lg:gap-12">
            {PROGRAMME.map((item) => {
              const look = CAPSULE[item.tone as keyof typeof CAPSULE];
              return (
                <article
                  key={item.id}
                  className={`lift mx-auto flex w-full max-w-xs flex-col items-center rounded-[9rem] border-2 ${look.ring} ${look.fill} px-6 pt-8 pb-8 text-center`}
                >
                  <Pill className="bg-paper text-teal">{item.id === "papers" ? "By track" : item.id === "posters" ? "Open hall" : "Whole room"}</Pill>
                  <div className="my-8">{look.shape}</div>
                  <p className="min-h-24 text-base leading-relaxed text-ink">{item.body}</p>
                  <h3 className={`mt-6 rounded-full px-8 pt-2.5 pb-1.5 font-display text-2xl font-bold ${look.label}`}>{item.title}</h3>
                </article>
              );
            })}
          </div>

          <p className="mx-auto mt-10 max-w-2xl text-center text-base text-ink-muted">
            You can present as a {FORMATS.map((f) => f.title.toLowerCase()).slice(0, -1).join(", ")} or a{" "}
            {FORMATS[FORMATS.length - 1].title.toLowerCase()}.
          </p>
          <div className="mt-8 text-center">
            <ButtonLink href="/submit" className="pr-3">
              Submit research <ArrowBadge />
            </ButtonLink>
          </div>
        </div>
      </section>

      <section id="dates" className="on-dark bg-teal-panel py-20 text-parchment md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className={`${h2} text-center text-parchment/80`}>Dates and venue</h2>
          </Reveal>

          <div className="relative mt-10 overflow-hidden rounded-[2.5rem] bg-teal px-6 py-14 sm:rounded-[3.5rem] sm:px-12 sm:py-20">
            <Burst color="var(--lagoon)" className="sticker absolute -top-10 -right-8 size-44 opacity-60" />
            <Clover color="var(--lagoon)" className="absolute -bottom-12 -left-8 size-48 opacity-50" />
            <div className="relative text-center">
              {CONFERENCE.startDate ? (
                <Countdown to={CONFERENCE.startDate} />
              ) : (
                <p className="mx-auto max-w-xl font-display text-[2rem] leading-tight font-bold sm:text-[2.75rem]">
                  The conference takes place in 2027. The exact days are being set.
                </p>
              )}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Pill className="min-h-11 bg-yellow px-5 text-teal">{CONFERENCE.dateLabel ?? "Dates to be announced"}</Pill>
                <Pill className="min-h-11 bg-turquoise px-5 text-teal">{CONFERENCE.venue ?? "Venue to be announced"}</Pill>
              </div>
            </div>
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

          <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3">
            {SPEAKER_SLOTS.map((slot, n) => (
              <li key={slot} className="flex flex-col items-center text-center">
                <div className="relative w-full max-w-[13rem]">
                  <div className={`${BLOBS[n]} ${BLOB_TONES[n]} flex aspect-square items-end justify-center overflow-hidden`}>
                    <svg aria-hidden="true" viewBox="0 0 100 100" className="w-3/4 text-teal/25" fill="currentColor">
                      <circle cx="50" cy="42" r="19" />
                      <path d="M12 104c0-22 17-36 38-36s38 14 38 36z" />
                    </svg>
                  </div>
                  <span className="absolute -top-3 left-1">{STICKERS[n % STICKERS.length]}</span>
                </div>
                <div className="mt-5 rounded-[1.75rem] border border-teal/20 bg-paper px-5 py-2.5">
                  <p className="font-display text-lg leading-tight font-bold text-teal">To be announced</p>
                  <p className="text-sm text-ink-muted">{slot}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-14 text-center">
            <a
              href={`mailto:${CONFERENCE.email}?subject=Speaker%20suggestion%20for%20the%202027%20conference`}
              className={buttonClass("primary", "pr-3")}
            >
              Suggest a speaker <ArrowBadge />
            </a>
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

          <div className="mt-12 grid gap-6">
            {PARTNER_TIERS.map((tier) => (
              <div key={tier.title} className="rounded-[2rem] bg-gradient-to-b from-paper to-[#e6f5f6] px-6 py-10 text-center sm:px-10">
                <h3 className="font-display text-[1.75rem] font-bold text-teal">{tier.title}</h3>
                <p className="mx-auto mt-1 max-w-md text-base text-ink-muted">{tier.body}</p>
                <ul className="mt-6 flex flex-wrap justify-center gap-4">
                  {Array.from({ length: tier.places }, (_, n) => (
                    <li
                      key={n}
                      className={`flex items-center justify-center rounded-2xl border-2 border-dashed border-teal/25 text-base font-medium text-ink-muted ${
                        tier.places === 1 ? "h-24 w-72" : "h-20 w-40 sm:w-48"
                      }`}
                    >
                      Open place
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <a
              href={`mailto:${CONFERENCE.email}?subject=Partnering%20with%20the%202027%20conference`}
              className={buttonClass("primary", "pr-3")}
            >
              Become a partner <ArrowBadge />
            </a>
          </div>
        </div>
      </section>

      <section id="process" className="bg-paper py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal className="text-center">
            <h2 className={`${h2} text-teal`}>From abstract to the room</h2>
          </Reveal>
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((step, n) => (
              <li key={step.title} className="rounded-[2rem] bg-parchment-soft p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-teal pt-1 font-display text-xl font-bold text-yellow">
                  {n + 1}
                </span>
                <h3 className="mt-4 font-display text-[1.375rem] leading-tight font-semibold text-teal">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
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

      <section className="bg-gradient-to-b from-parchment-soft to-[#dff3f4] py-20 text-center md:py-28">
        <Reveal className="mx-auto max-w-2xl px-4">
          <h2 className={`${h2} text-teal`}>Your work deserves a wider room</h2>
          <p className="mx-auto mt-4 max-w-md text-[1.0625rem] leading-relaxed text-ink-muted">
            Send an abstract of up to {CONFERENCE.abstractWordLimit} words. It takes a few minutes.
          </p>
          <ButtonLink href="/submit" variant="lagoon" className="mt-8 min-h-12 pr-3">
            Submit research <ArrowBadge />
          </ButtonLink>
        </Reveal>
      </section>
    </>
  );
}
