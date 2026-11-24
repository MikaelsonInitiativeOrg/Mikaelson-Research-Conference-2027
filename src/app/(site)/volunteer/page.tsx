import type { Metadata } from "next";
import { VolunteerForm } from "@/components/volunteer-form";
import { CONFERENCE } from "@/lib/content";
import { blobEnabled } from "@/lib/papers";

export const metadata: Metadata = {
  title: "Volunteer",
  description: `Apply to volunteer at the ${CONFERENCE.name}: at the welcome desk, in sessions, with the programme, media, tech or logistics.`,
};

export default function VolunteerPage() {
  return (
    <section
      className="flex min-h-[calc(100svh-4.25rem)] items-center bg-parchment-soft px-4 py-16 sm:py-24"
      style={{
        backgroundImage: "linear-gradient(to right, rgb(0 62 69 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(0 62 69 / 0.05) 1px, transparent 1px)",
        backgroundSize: "64px 64px",
      }}
    >
      <VolunteerForm cvEnabled={blobEnabled()} />
    </section>
  );
}
