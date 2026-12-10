import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecruitmentForm } from "@/components/recruitment-form";
import { CONFERENCE } from "@/lib/content";
import { blobEnabled } from "@/lib/papers";
import { getPublicPositionBySlug, listPublicPositions } from "@/lib/recruitment/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const position = await getPublicPositionBySlug(slug);
  if (!position) return { title: "Apply — Organising Team" };
  return {
    title: `Apply: ${position.title}`,
    description: `Submit your application for ${position.title} on the ${CONFERENCE.name} organising team.`,
  };
}

export default async function RecruitmentPositionApplyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [position, positions] = await Promise.all([
    getPublicPositionBySlug(slug),
    listPublicPositions(),
  ]);

  if (!position) notFound();

  return (
    <section
      className="min-h-[calc(100svh-4.25rem)] bg-parchment-soft px-4 py-14 sm:py-20"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgb(0 62 69 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(0 62 69 / 0.05) 1px, transparent 1px)",
        backgroundSize: "64px 64px",
      }}
    >
      <RecruitmentForm
        positions={positions}
        initialRoleSlug={position.slug}
        blobUploadEnabled={blobEnabled()}
      />
    </section>
  );
}
