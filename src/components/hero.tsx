import Image from "next/image";
import type { CSSProperties } from "react";
import { HeroVideo } from "@/components/hero-video";
import { WovenBand } from "@/components/pattern";
import { ArrowBadge } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";
import { CONFERENCE } from "@/lib/content";

const i = (n: number) => ({ "--i": n }) as CSSProperties;

export function Hero() {
  return (
    <section className="hero-ground on-dark relative isolate -mt-[4.25rem] overflow-hidden pt-[4.25rem]">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <HeroVideo />
        <div className="hero-wash absolute inset-0" />
      </div>
      <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-20 sm:pt-24 sm:pb-28 lg:pt-36 lg:pb-40">
        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <p className="rise text-sm font-medium text-parchment/85" style={i(0)}>
            Hosted by
          </p>
          <div className="rise mt-2 flex items-center justify-center gap-2.5" style={i(0)}>
            <Image src="/logos/mark-dark.svg" alt="" width={30} height={30} priority />
            <span className="font-display text-[0.95rem] leading-none font-bold whitespace-nowrap text-parchment sm:text-lg">{CONFERENCE.host}</span>
          </div>

          <h1 className="rise mt-6 font-display text-[3rem] leading-[0.98] font-bold text-parchment sm:text-[4.25rem] lg:text-[5.25rem]" style={i(1)}>
            <span className="sr-only">Mikaelson Institute </span>Research Conference 2027
          </h1>

          <p className="rise mx-auto mt-5 max-w-xl font-display text-[1.5rem] leading-tight font-semibold text-balance text-yellow sm:text-[1.875rem]" style={i(2)}>
            {/* Breaks after the colon: "At the Frontier:" over "Knowledge Production from Africa". */}
            {CONFERENCE.theme.split(/(?<=:)\s+/).map((part, n) => (
              <span key={n} className="block">{part}</span>
            ))}
          </p>

          {CONFERENCE.dateLabel && CONFERENCE.startDate && (
            <p className="rise mt-5 font-display text-xl leading-tight font-bold text-parchment sm:text-2xl" style={i(2)}>
              <time dateTime={CONFERENCE.startDate.slice(0, 10)}>{CONFERENCE.dateLabel}</time>
            </p>
          )}

          <p className="rise mt-6 text-lg font-semibold text-turquoise" style={i(2)}>
            The call for research is open
          </p>
          <p className="rise mx-auto mt-1 max-w-md text-[1.0625rem] leading-relaxed text-parchment/90" style={i(2)}>
            Researchers, scientists, students, health workers, engineers, religious leaders and policymakers, in one room.
          </p>

          <div className="rise mt-8 flex flex-wrap justify-center gap-3" style={i(3)}>
            <ButtonLink href="/submit" variant="highlight" className="min-h-12 pr-3">
              Submit research <ArrowBadge tone="dark" />
            </ButtonLink>
            <ButtonLink href="/tickets" variant="light" className="min-h-12 pr-3">
              Get tickets <ArrowBadge tone="dark" />
            </ButtonLink>
          </div>
        </div>
      </div>
      <WovenBand size={28} />
    </section>
  );
}
