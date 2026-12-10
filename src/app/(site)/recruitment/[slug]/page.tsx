import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/sections";
import { CONFERENCE } from "@/lib/content";
import { formatDeadline, isDeadlinePassed } from "@/lib/recruitment/positions";
import {
  getPublicPositionBySlug,
  isPositionAcceptingApplications,
  listPublicPositions,
} from "@/lib/recruitment/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const position = await getPublicPositionBySlug(slug);
  if (!position) return { title: "Position not found" };
  return {
    title: `${position.title} — Organising Team`,
    description: `${position.shortDescription} Apply to join the ${CONFERENCE.name} organising team.`,
  };
}

export default async function RecruitmentPositionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [position, allPositions] = await Promise.all([
    getPublicPositionBySlug(slug),
    listPublicPositions(),
  ]);

  if (!position) notFound();

  const accepting = isPositionAcceptingApplications(position);
  const deadlinePassed = isDeadlinePassed(position.deadline);
  const otherPositions = allPositions.filter((p) => p.slug !== position.slug).slice(0, 3);

  return (
    <>
      <PageIntro title={position.title}>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-parchment/75">
          {position.department}
        </p>
        <p>{position.shortDescription}</p>
      </PageIntro>

      <section className="mx-auto max-w-5xl px-6 py-12 sm:px-10 sm:py-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-teal/10 pb-6">
          <Link
            href="/recruitment"
            className="text-sm font-medium text-ink/70 hover:text-ink"
          >
            ← Back to all organising team roles
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                accepting
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20"
                  : "bg-[#062b30]/10 text-ink/70"
              }`}
            >
              {accepting
                ? "Accepting applications"
                : deadlinePassed
                  ? "Deadline passed"
                  : "Closed"}
            </span>
            {accepting && (
              <Link
                href={`/recruitment/${position.slug}/apply`}
                className="inline-flex items-center rounded-md bg-[#062b30] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#062b30]/90"
              >
                Apply Now
              </Link>
            )}
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          <div className="space-y-10">
            <div>
              <h2 className="font-serif text-2xl font-medium text-ink">
                Role Summary
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink/80">
                {position.summary}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-medium text-ink">
                Key Responsibilities
              </h2>
              <ul className="mt-4 space-y-3">
                {position.responsibilities.map((item, idx) => (
                  <li key={idx} className="flex gap-3 text-base leading-relaxed text-ink/80">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-turquoise" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-medium text-ink">
                Ideal Profile & Required Qualifications
              </h2>
              <ul className="mt-4 space-y-3">
                {position.qualifications.map((item, idx) => (
                  <li key={idx} className="flex gap-3 text-base leading-relaxed text-ink/80">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#062b30]/40" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-teal/12 bg-parchment-soft p-6 sm:p-8">
              <h3 className="font-serif text-xl font-medium text-ink">
                Commitment & Expectations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                This is a core committee role requiring a consistent weekly commitment
                (3–8+ hours/week), attendance at weekly coordination check-ins, and
                adherence to the Mikaelson Institute Code of Conduct and confidentiality
                standards.
              </p>
              {accepting ? (
                <div className="mt-5">
                  <Link
                    href={`/recruitment/${position.slug}/apply`}
                    className="inline-flex items-center rounded-md bg-[#062b30] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#062b30]/90"
                  >
                    Apply for {position.title}
                  </Link>
                </div>
              ) : (
                <p className="mt-4 text-sm font-medium text-ink/70">
                  Applications for this position are currently closed.
                </p>
              )}
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-lg border border-teal/12 bg-white p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink/55">
                Position Overview
              </h3>
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="text-ink/55">Department / Team</dt>
                  <dd className="mt-0.5 font-medium text-ink">{position.department}</dd>
                </div>
                <div>
                  <dt className="text-ink/55">Reports To</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {position.reportsTo || "Conference Leadership"}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink/55">Application Deadline</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {formatDeadline(position.deadline)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink/55">Location / Format</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    Remote planning + Lagos on-site conference
                  </dd>
                </div>
              </dl>
            </div>

            {otherPositions.length > 0 && (
              <div className="rounded-lg border border-teal/12 bg-white p-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink/55">
                  Other Open Roles
                </h3>
                <ul className="mt-4 space-y-3 text-sm">
                  {otherPositions.map((other) => (
                    <li key={other.slug}>
                      <Link
                        href={`/recruitment/${other.slug}`}
                        className="block font-medium text-ink hover:text-lagoon"
                      >
                        {other.title}
                      </Link>
                      <span className="text-xs text-ink/55">{other.department}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
