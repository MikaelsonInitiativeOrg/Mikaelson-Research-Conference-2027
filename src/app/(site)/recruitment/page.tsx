import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/sections";
import { RecruitmentPositionsList } from "@/components/recruitment-positions-list";
import { CONFERENCE } from "@/lib/content";
import { RECRUITMENT_INTRO } from "@/lib/recruitment/form";
import { listPublicPositions } from "@/lib/recruitment/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Organising Team Recruitment",
  description: `Join the core planning and organising team for the ${CONFERENCE.name}. Explore 5 leadership and operational roles.`,
};

export default async function RecruitmentPage() {
  const positions = await listPublicPositions();

  return (
    <>
      <PageIntro title="Build the 2027 conference with us">
        <p>{RECRUITMENT_INTRO.paragraphs[0]}</p>
      </PageIntro>

      <section className="mx-auto max-w-6xl px-6 py-12 sm:px-10 sm:py-16">
        <div className="mb-10 rounded-2xl border border-teal/15 bg-parchment-soft p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-teal">
            Before you apply
          </h2>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink/85">
            <p>{RECRUITMENT_INTRO.paragraphs[1]}</p>
            <p>{RECRUITMENT_INTRO.paragraphs[2]}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <Link
              href="/recruitment/apply"
              className="inline-flex items-center rounded-md bg-teal px-4 py-2 font-medium text-parchment transition-colors hover:bg-teal/90"
            >
              Start Application
            </Link>
            <Link
              href="/volunteer"
              className="font-medium text-lagoon underline-offset-4 hover:underline"
            >
              Looking for one-day event volunteering instead? →
            </Link>
          </div>
        </div>

        <RecruitmentPositionsList positions={positions} />
      </section>
    </>
  );
}
