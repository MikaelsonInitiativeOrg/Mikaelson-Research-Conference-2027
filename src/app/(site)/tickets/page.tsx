import type { Metadata } from "next";
import { PageIntro } from "@/components/sections";
import { TicketForm } from "@/components/ticket-form";
import { CONFERENCE, TICKETS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Tickets",
  description: `Get a ticket to the ${CONFERENCE.name}.`,
};

const priced = TICKETS.some((ticket) => ticket.price !== null);

export default function TicketsPage() {
  return (
    <>
      <PageIntro title="Tickets">
        <p>
          {priced
            ? "Buy your place in the room. You do not need to be presenting to attend."
            : "Hold your place in the room. You do not need to be presenting to attend, and nothing is charged until prices are announced."}
        </p>
      </PageIntro>

      <section className="bg-parchment py-12 md:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <TicketForm />
        </div>
      </section>
    </>
  );
}
