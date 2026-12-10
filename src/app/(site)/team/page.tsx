import type { Metadata } from "next";
import { ClosingCta, PageIntro, h2 } from "@/components/sections";
import { ArrowBadge } from "@/components/shapes";
import { TeamGroup } from "@/components/team-grid";
import { ButtonLink } from "@/components/ui/button";
import { CONFERENCE, TEAM } from "@/lib/content";

export const metadata: Metadata = {
  title: "Team",
  description: `The people organising the ${CONFERENCE.name}.`,
};

/**
 * The organising team, by group, from TEAM in content.ts, as a grid of portraits. Names are never
 * invented: a group with nobody listed yet shows empty squares marked as being confirmed.
 */
export default function TeamPage() {
  const anyone = TEAM.some((g) => g.members.length);

  return (
    <>
      <PageIntro title="The team">
        <p>
          The {CONFERENCE.shortName} is organised by the {CONFERENCE.host}.{" "}
          {anyone ? "These are the people making it happen." : "Names appear here as each person is confirmed."}
        </p>
      </PageIntro>

      <section className="bg-parchment-soft py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-16 px-4">
          {TEAM.map((g) => (
            <TeamGroup key={g.group} {...g} />
          ))}
        </div>
      </section>

      <section className="bg-parchment py-16 md:py-24">
        <div className="mx-auto grid max-w-5xl gap-8 px-4">
          <div className="on-dark rounded-[2rem] bg-teal p-8 text-parchment sm:p-12">
            <h2 className={h2}>Join the team</h2>
            <p className="mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-parchment/85">
              Seven seats at the frontier.<br></br>
              Help bring At the Frontier: Knowledge Production from Africa to life in 2027.<br></br>
              Pick a door and walk through.
            </p>
            <ButtonLink href="/recruitment" variant="highlight" className="mt-7 pr-3">
              Apply to join <ArrowBadge tone="dark" />
            </ButtonLink>
          </div>

          <div className="on-dark rounded-[2rem] bg-teal p-8 text-parchment sm:p-12">
            <h2 className={h2}>Join us as a volunteer</h2>
            <p className="mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-parchment/85">
              The conference needs people at the welcome desk, in the sessions, behind the cameras and on the programme. If
              you would like to help, apply in a few minutes.
            </p>
            <ButtonLink href="/volunteer" variant="highlight" className="mt-7 pr-3">
              Apply to volunteer <ArrowBadge tone="dark" />
            </ButtonLink>
          </div>
        </div>
      </section>

      <ClosingCta from="from-parchment" />
    </>
  );
}
