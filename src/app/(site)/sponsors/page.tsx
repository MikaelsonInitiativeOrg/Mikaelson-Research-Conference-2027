import type { Metadata } from "next";
import { ClosingCta, PageIntro, SponsorTiers, h2, lead } from "@/components/sections";
import { ArrowBadge } from "@/components/shapes";
import { buttonClass } from "@/components/ui/button";
import { CONFERENCE, SPONSOR_TIERS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Sponsors",
  description: "Sponsor the conference: host a track, fund student places or sponsor a session.",
};

const places = SPONSOR_TIERS.reduce((sum, tier) => sum + tier.places, 0);
const sponsorMail = `mailto:${CONFERENCE.email}?subject=Sponsoring%20the%202027%20conference`;

export default function SponsorsPage() {
  return (
    <>
      <PageIntro title="Sponsors">
        <p>
          There are {places} sponsor places across {SPONSOR_TIERS.length} tiers, and every one is open. Sponsors are
          named here as they join.
        </p>
        <a href={sponsorMail} className={buttonClass("highlight", "mt-7 min-h-12 pr-3")}>
          Sponsor us <ArrowBadge tone="dark" />
        </a>
      </PageIntro>

      <section className="bg-parchment py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4">
          <SponsorTiers />
        </div>
      </section>

      <section className="bg-parchment-soft py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className={`${h2} text-teal`}>Put your name beside the work</h2>
          <p className={`mx-auto mt-4 max-w-xl ${lead}`}>
            Email us with the name of your organisation and the tier you have in mind. We will reply with what is still
            open and what each place involves.
          </p>
          <a href={sponsorMail} className={buttonClass("highlight", "mt-8 min-h-12 pr-3")}>
            Sponsor us <ArrowBadge tone="dark" />
          </a>
          <p className="mt-6 text-base text-ink-muted">
            Or write to{" "}
            <a href={`mailto:${CONFERENCE.email}`} className="font-semibold text-teal underline underline-offset-4">
              {CONFERENCE.email}
            </a>
            .
          </p>
        </div>
      </section>

      <ClosingCta />
    </>
  );
}
