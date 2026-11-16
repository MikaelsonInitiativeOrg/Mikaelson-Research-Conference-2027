import type { Metadata } from "next";
import { ClosingCta, PageIntro, PartnerTiers, h2, lead } from "@/components/sections";
import { ArrowBadge, Clover } from "@/components/shapes";
import { buttonClass } from "@/components/ui/button";
import { CONFERENCE, PARTNER_TIERS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Partners",
  description: "Partner with the conference: host a track, fund student places or sponsor a session.",
};

const places = PARTNER_TIERS.reduce((sum, tier) => sum + tier.places, 0);

export default function PartnersPage() {
  return (
    <>
      <PageIntro title="Partners" shape={<Clover color="var(--lagoon)" className="size-56 sm:size-72" />}>
        <p>
          There are {places} partner places across {PARTNER_TIERS.length} tiers, and every one is open. Partners are
          named here as they join.
        </p>
      </PageIntro>

      <section className="bg-parchment py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-4">
          <PartnerTiers />
        </div>
      </section>

      <section className="bg-parchment-soft py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className={`${h2} text-teal`}>Become a partner</h2>
          <p className={`mx-auto mt-4 max-w-xl ${lead}`}>
            Email us with the name of your organisation and the tier you have in mind. We will reply with what is still
            open and what each place involves.
          </p>
          <a
            href={`mailto:${CONFERENCE.email}?subject=Partnering%20with%20the%202027%20conference`}
            className={buttonClass("primary", "mt-8 pr-3")}
          >
            Become a partner <ArrowBadge />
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
