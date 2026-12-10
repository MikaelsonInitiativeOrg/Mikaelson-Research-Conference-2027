import type { Metadata } from "next";
import { RecruitmentForm } from "@/components/recruitment-form";
import { CONFERENCE } from "@/lib/content";
import { blobEnabled } from "@/lib/papers";
import { listPublicPositions } from "@/lib/recruitment/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apply — Organising Team",
  description: `Apply to join the core planning and organising team for the ${CONFERENCE.name}.`,
};

export default async function RecruitmentApplyPage() {
  const positions = await listPublicPositions();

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
        blobUploadEnabled={blobEnabled()}
      />
    </section>
  );
}
