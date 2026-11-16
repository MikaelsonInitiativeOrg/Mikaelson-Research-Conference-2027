import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { HeroVideo } from "@/components/hero-video";
import { ArrowBadge, Burst, Clover, Twin } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";
import { CONFERENCE } from "@/lib/content";

const i = (n: number, tilt = "0deg") => ({ "--i": n, "--tilt": tilt }) as CSSProperties;

function Card({
  n,
  tilt,
  shape,
  place,
  tone,
  title,
  body,
  sticker,
}: {
  n: number;
  tilt: string;
  shape: string;
  place: string;
  tone: string;
  title: string;
  body: string;
  sticker: ReactNode;
}) {
  return (
    <div className={`pop relative ${place}`} style={i(n, tilt)}>
      <div className={`${shape} ${tone} flex aspect-[5/4] flex-col justify-center overflow-hidden p-[14%] max-lg:text-center lg:justify-end`}>
        <p className="font-display text-lg leading-tight font-bold sm:text-xl lg:text-2xl">{title}</p>
        <p className="mt-1 hidden text-sm leading-snug opacity-85 sm:block">{body}</p>
      </div>
      {sticker}
    </div>
  );
}

export function Hero() {
  return (
    <section className="hero-ground on-dark relative isolate -mt-[4.25rem] overflow-hidden pt-[4.25rem]">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <HeroVideo />
        <div className="hero-wash absolute inset-0" />
      </div>
      <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-16 lg:min-h-[44rem] lg:pt-28 lg:pb-24">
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

          <p className="rise mt-6 text-lg font-semibold text-turquoise" style={i(2)}>
            The call for research is open
          </p>
          <p className="rise mx-auto mt-1 max-w-md text-[1.0625rem] leading-relaxed text-parchment/90" style={i(2)}>
            Researchers, scientists, students, doctors, engineers, religious leaders and politicians, in one room.
          </p>

          <div className="rise mt-8 flex flex-wrap justify-center gap-3" style={i(3)}>
            <ButtonLink href="/submit" variant="lagoon" className="min-h-12 pr-3">
              Submit research <ArrowBadge />
            </ButtonLink>
            <ButtonLink href="/#dates" variant="light" className="min-h-12 pr-3">
              Register interest <ArrowBadge />
            </ButtonLink>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-2 gap-5 sm:gap-8 lg:mt-0 lg:block" aria-hidden="true">
          <Card
            n={0}
            tilt="-3deg"
            shape="blob-a"
            place="lg:absolute lg:top-24 lg:left-0 lg:w-60"
            tone="bg-parchment text-teal"
            title="Seven tracks"
            body="From history to health and engineering"
            sticker={<Clover className="sticker absolute -top-4 right-0 size-10 lg:size-14" />}
          />
          <Card
            n={1}
            tilt="4deg"
            shape="blob-b"
            place="lg:absolute lg:top-16 lg:right-0 lg:w-56"
            tone="bg-turquoise text-teal"
            title="Every calling"
            body="Submit in the capacity you hold"
            sticker={<Burst className="sticker absolute -top-4 -left-1 size-10 lg:size-14" />}
          />
          <Card
            n={2}
            tilt="3deg"
            shape="blob-c"
            place="lg:absolute lg:bottom-10 lg:left-12 lg:w-56"
            tone="bg-yellow text-teal"
            title="Five ways to present"
            body="Papers, posters, panels and more"
            sticker={<Twin className="sticker absolute -top-4 left-0 size-10 lg:size-14" />}
          />
          <Card
            n={3}
            tilt="-4deg"
            shape="blob-d"
            place="lg:absolute lg:right-10 lg:bottom-6 lg:w-60"
            tone="bg-lagoon text-paper"
            title="One room"
            body="Your work, heard beyond your field"
            sticker={<Burst color="var(--turquoise)" className="sticker absolute -top-4 right-0 size-10 lg:size-12" />}
          />
        </div>
      </div>
    </section>
  );
}
