"use client";

import { useState, type KeyboardEvent } from "react";
import { Lattice, Motif, WovenBand } from "@/components/pattern";
import { ArrowBadge } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";
import { CAPACITIES } from "@/lib/content";

/** Who the conference is for: a roll of the eight callings beside a cloth-bound card for the one chosen. */
export function Capacities() {
  const [active, setActive] = useState(CAPACITIES[0].id);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = CAPACITIES.findIndex((c) => c.id === active);
    const next = CAPACITIES[(index + step + CAPACITIES.length) % CAPACITIES.length];
    setActive(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-14">
      <div role="tablist" aria-label="Capacity" onKeyDown={onKeyDown} className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:gap-0 lg:border-t lg:border-teal/15">
        {CAPACITIES.map((capacity, n) => (
          <button
            key={capacity.id}
            type="button"
            role="tab"
            id={`tab-${capacity.id}`}
            aria-selected={capacity.id === active}
            aria-controls={`panel-${capacity.id}`}
            tabIndex={capacity.id === active ? 0 : -1}
            onClick={() => setActive(capacity.id)}
            className="capacity-tab group inline-flex min-h-11 items-center gap-2.5 rounded-full border border-teal/20 bg-paper py-1.5 pr-4 pl-2 text-left text-sm font-semibold text-teal aria-selected:border-teal aria-selected:bg-teal aria-selected:text-parchment lg:min-h-0 lg:gap-4 lg:rounded-none lg:border-0 lg:border-b lg:border-teal/15 lg:bg-transparent lg:px-0 lg:py-3.5 lg:font-display lg:text-[1.625rem] lg:leading-none lg:font-bold lg:text-teal/45 lg:hover:text-teal lg:aria-selected:border-teal/15 lg:aria-selected:bg-transparent lg:aria-selected:text-teal"
          >
            <Motif n={n} className="size-7 shrink-0 rounded-full opacity-45 grayscale group-aria-selected:opacity-100 group-aria-selected:grayscale-0 lg:size-9 lg:rounded-lg" />
            <span className="lg:pt-1.5">{capacity.label}</span>
          </button>
        ))}
      </div>

      {CAPACITIES.map((capacity) => (
        <div
          key={capacity.id}
          role="tabpanel"
          id={`panel-${capacity.id}`}
          aria-labelledby={`tab-${capacity.id}`}
          hidden={capacity.id !== active}
          className="on-dark relative isolate overflow-hidden rounded-[2rem] bg-teal text-parchment lg:sticky lg:top-28"
        >
          <Lattice className="-z-10 opacity-[0.09]" />
          <WovenBand size={20} />
          <div className="p-7 sm:p-10">
            <p className="font-display text-[1.625rem] leading-[1.2] font-semibold sm:text-[2rem]">{capacity.lead}</p>
            <h3 className="mt-8 text-sm font-semibold text-turquoise">Work that fits</h3>
            <ul className="mt-3 border-t border-parchment/20">
              {capacity.fits.map((fit) => (
                <li key={fit} className="flex items-center gap-3 border-b border-parchment/20 py-3.5 text-[1.0625rem]">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rotate-45 bg-yellow" />
                  {fit}
                </li>
              ))}
            </ul>
            <ButtonLink href={`/submit?capacity=${capacity.id}`} variant="highlight" className="mt-8 min-h-12 pr-3">
              Submit as {capacity.as} <ArrowBadge tone="dark" />
            </ButtonLink>
          </div>
        </div>
      ))}
    </div>
  );
}
