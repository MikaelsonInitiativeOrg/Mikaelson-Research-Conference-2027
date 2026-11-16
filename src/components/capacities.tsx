"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { ClippedTabs } from "@/components/ui/clipped-tabs";
import { CAPACITIES } from "@/lib/content";

export function Capacities() {
  const [active, setActive] = useState(CAPACITIES[0].id);

  return (
    <div>
      <ClippedTabs
        ariaLabel="Capacity"
        items={CAPACITIES.map(({ id, label }) => ({ id, label }))}
        active={active}
        onChange={setActive}
      />

      {CAPACITIES.map((capacity) => (
        <div
          key={capacity.id}
          role="tabpanel"
          id={`panel-${capacity.id}`}
          aria-labelledby={`tab-${capacity.id}`}
          hidden={capacity.id !== active}
          className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-14"
        >
          <div>
            <p className="font-display text-[1.75rem] leading-[1.2] font-semibold text-teal sm:text-[2.125rem]">
              {capacity.lead}
            </p>
            <ButtonLink href={`/submit?capacity=${capacity.id}`} className="mt-7">
              Submit as {capacity.as}
            </ButtonLink>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink-muted">Work that fits</h3>
            <ul className="mt-3 border-t border-teal/15">
              {capacity.fits.map((fit) => (
                <li key={fit} className="border-b border-teal/15 py-3.5 text-[1.0625rem] text-ink">
                  {fit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}
