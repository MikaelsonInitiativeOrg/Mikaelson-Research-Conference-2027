import type { ReactNode } from "react";
import { Countdown } from "@/components/countdown";
import { Reveal } from "@/components/reveal";
import { ArrowBadge, Burst, Clover, Pill, Twin } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";
import { Lattice, WovenBand } from "@/components/pattern";
import { CONFERENCE, SPONSOR_TIERS, PROGRAMME, SPEAKER_SLOTS, STEPS } from "@/lib/content";

// Blocks shared by the home page and the section pages, so each is written once.

export const h2 = "font-display text-[2.25rem] leading-[1.08] font-bold sm:text-[3rem]";
export const lead = "text-[1.0625rem] leading-relaxed text-ink-muted";

/** The teal band that opens every section page. It slides under the floating header, like the hero. */
export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="on-dark relative isolate -mt-[4.25rem] overflow-hidden bg-teal pt-[4.25rem] text-parchment">
      <div aria-hidden="true" className="intro-lattice absolute inset-y-0 right-0 -z-10 w-full sm:w-3/5">
        <Lattice />
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-14 pb-16 lg:pt-24 lg:pb-24">
        <h1 className="rise font-display text-[2.75rem] leading-[1.02] font-bold sm:text-[4rem]">{title}</h1>
        <div className="rise mt-5 max-w-2xl text-lg leading-relaxed text-parchment/85" style={{ ["--i" as string]: 1 }}>
          {children}
        </div>
      </div>
      <WovenBand />
    </section>
  );
}

const CAPSULE = {
  lagoon: { ring: "border-lagoon", fill: "bg-[#d7ebec]", label: "bg-lagoon text-paper", shape: <Clover color="var(--lagoon)" className="size-28" /> },
  teal: { ring: "border-teal", fill: "bg-parchment", label: "bg-teal text-parchment", shape: <Twin color="var(--teal)" className="size-28" /> },
  yellow: { ring: "border-[#d9b800]", fill: "bg-[#fff6c4]", label: "bg-yellow text-teal", shape: <Burst color="#f2cf1d" className="size-28" /> },
} as const;

const CAPSULE_TAG: Record<string, string> = { papers: "By track", posters: "Open hall", panels: "Whole room" };

/** The three kinds of session, as capsules. */
export function SessionCapsules() {
  return (
    <div className="grid gap-8 sm:grid-cols-3 sm:gap-6 lg:gap-12">
      {PROGRAMME.map((item) => {
        const look = CAPSULE[item.tone as keyof typeof CAPSULE];
        return (
          <article
            key={item.id}
            className={`lift mx-auto flex w-full max-w-xs flex-col items-center rounded-[9rem] border-2 ${look.ring} ${look.fill} px-6 pt-8 pb-8 text-center`}
          >
            <Pill className="bg-paper text-teal">{CAPSULE_TAG[item.id]}</Pill>
            <div className="my-8">{look.shape}</div>
            <p className="min-h-24 text-base leading-relaxed text-ink">{item.body}</p>
            <h3 className={`mt-6 rounded-full px-8 pt-2.5 pb-1.5 font-display text-2xl font-bold ${look.label}`}>{item.title}</h3>
          </article>
        );
      })}
    </div>
  );
}

/** Dates and venue, or "to be announced" until they are set in content.ts. Sits on a dark ground. */
export function DatesPanel() {
  return (
    <div className="relative overflow-hidden rounded-[2.5rem] bg-teal px-6 py-14 sm:rounded-[3.5rem] sm:px-12 sm:py-20">
      <Burst color="var(--lagoon)" className="sticker absolute -top-10 -right-8 size-44 opacity-60" />
      <Clover color="var(--lagoon)" className="absolute -bottom-12 -left-8 size-48 opacity-50" />
      <div className="relative text-center">
        {CONFERENCE.startDate ? (
          <Countdown
            to={CONFERENCE.startDate}
            end={CONFERENCE.endDate}
            live="The conference is under way."
            over={`The conference took place on ${CONFERENCE.dateLabel}. Thank you for coming.`}
          />
        ) : (
          <p className="mx-auto max-w-xl font-display text-[2rem] leading-tight font-bold sm:text-[2.75rem]">
            The conference takes place in 2027. The exact days are being set.
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {CONFERENCE.dateLabel && CONFERENCE.days.length ? (
            CONFERENCE.days.map((day) => (
              <Pill key={day} className="min-h-11 bg-yellow px-5 text-teal">{day}</Pill>
            ))
          ) : (
            <Pill className="min-h-11 bg-yellow px-5 text-teal">{CONFERENCE.dateLabel ?? "Dates to be announced"}</Pill>
          )}
          <Pill className="min-h-11 bg-turquoise px-5 text-teal">{CONFERENCE.venue ?? "Venue to be announced"}</Pill>
        </div>
      </div>
    </div>
  );
}

const BLOBS = ["blob-a", "blob-b", "blob-c", "blob-d", "blob-b", "blob-a"];
const BLOB_TONES = ["bg-[#d7ebec]", "bg-[#fff6c4]", "bg-parchment", "bg-parchment", "bg-[#d7ebec]", "bg-[#fff6c4]"];
const STICKERS = [
  <Twin key="s" color="var(--yellow)" className="size-11" />,
  <Clover key="s" color="var(--lagoon)" className="size-11" />,
  <Burst key="s" color="var(--turquoise)" className="size-11" />,
];

/** Speaker places. Every one reads "To be announced" until names are confirmed. */
export function SpeakerGrid() {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3">
      {SPEAKER_SLOTS.map((slot, n) => (
        <li key={slot} className="flex flex-col items-center text-center">
          <div className="relative w-full max-w-[13rem]">
            <div className={`${BLOBS[n % BLOBS.length]} ${BLOB_TONES[n % BLOB_TONES.length]} flex aspect-square items-end justify-center overflow-hidden`}>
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
  );
}

/** Sponsor tiers with their open places. */
export function SponsorTiers() {
  return (
    <div className="grid gap-6">
      {SPONSOR_TIERS.map((tier) => (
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
  );
}

/** The five steps from abstract to presenting. */
export function Steps() {
  return (
    <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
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
  );
}

/** The closing invitation to submit, used at the foot of every page. */
export function ClosingCta({ from = "from-parchment-soft" }: { from?: string }) {
  return (
    <section className={`bg-gradient-to-b ${from} to-[#dff3f4] py-20 text-center md:py-28`}>
      <Reveal className="mx-auto max-w-2xl px-4">
        <h2 className={`${h2} text-teal`}>Your work deserves a wider room</h2>
        <p className={`mx-auto mt-4 max-w-md ${lead}`}>
          Send an abstract of up to {CONFERENCE.abstractWordLimit} words. It takes a few minutes.
        </p>
        <ButtonLink href="/submit" variant="highlight" className="mt-8 min-h-12 pr-3">
          Submit research <ArrowBadge tone="dark" />
        </ButtonLink>
      </Reveal>
    </section>
  );
}
