import { Lattice, Motif, WovenBand } from "@/components/pattern";
import { CONFERENCE } from "@/lib/content";

type Props = { price: string; holder?: string; reference?: string; quantity?: number; ticketTitle?: string };

/** The ticket itself, drawn as a cloth-bound stub. Blank until someone reserves or buys it. Sits on parchment. */
export function TicketStub({ price, holder, reference, quantity = 1, ticketTitle }: Props) {
  const facts = [
    { term: "Dates", value: CONFERENCE.dateLabel ?? "To be announced" },
    { term: "Venue", value: CONFERENCE.venue ?? "To be announced" },
    { term: "Name", value: holder ?? "Yours, once reserved" },
    { term: "Admits", value: quantity === 1 ? "One" : String(quantity) },
  ];
  return (
    <div className="on-dark relative isolate overflow-hidden rounded-[1.75rem] bg-teal text-parchment">
      <Lattice className="-z-10 opacity-[0.09]" />
      <WovenBand size={22} />
      <div className="px-7 pt-7 pb-8">
        <p className="text-sm font-semibold text-turquoise">{ticketTitle ?? "Conference ticket"}</p>
        <p className="mt-2 font-display text-[2rem] leading-[1.02] font-bold sm:text-[2.375rem]">
          Research Conference <span className="text-yellow">2027</span>
        </p>
        <p className="mt-1.5 text-[0.95rem] text-parchment/75">{CONFERENCE.host}</p>
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5">
          {facts.map((fact) => (
            <div key={fact.term} className="min-w-0">
              <dt className="text-sm text-parchment/65">{fact.term}</dt>
              <dd className="mt-0.5 text-[1.0625rem] font-semibold break-words">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {/* The tear line, with a notch bitten out of each edge. */}
      <div aria-hidden="true" className="relative border-t-2 border-dashed border-parchment/35">
        <span className="absolute top-1/2 -left-3.5 size-7 -translate-y-1/2 rounded-full bg-parchment" />
        <span className="absolute top-1/2 -right-3.5 size-7 -translate-y-1/2 rounded-full bg-parchment" />
      </div>
      <div className="flex items-center justify-between gap-4 px-7 py-6">
        <div className="min-w-0">
          <p className="text-sm text-parchment/65">{reference ? "Reference" : "Price"}</p>
          <p className="mt-0.5 font-display text-[1.5rem] leading-tight font-bold break-words text-yellow">{reference ?? price}</p>
          {reference && <p className="mt-0.5 text-[0.95rem] text-parchment/75">{price}</p>}
        </div>
        <div aria-hidden="true" className="flex shrink-0 gap-1.5">
          {[0, 3, 4].map((n) => (
            <Motif key={n} n={n} className="size-9 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
