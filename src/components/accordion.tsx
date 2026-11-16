"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type AccordionItem = { id: string; title: string; summary?: string; content: ReactNode };

/**
 * One-open-at-a-time accordion. With `wipe`, the rows wipe in from the left
 * the first time the list scrolls into view, echoing the hero bands.
 */
export function Accordion({ items, tone, wipe }: { items: AccordionItem[]; tone: "dark" | "light"; wipe?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wipe || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [wipe]);

  const dark = tone === "dark";
  const line = dark ? "border-parchment/20" : "border-teal/15";

  return (
    <div ref={ref} className={`${wipe ? "wipe-group" : ""} border-t ${line}`} data-visible={!wipe || visible || undefined}>
      {items.map((item, i) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id} className={`${wipe ? "wipe-item" : ""} border-b ${line}`} style={{ "--i": i } as CSSProperties}>
            <h3>
              <button
                type="button"
                id={`acc-${item.id}`}
                aria-expanded={isOpen}
                aria-controls={`acc-panel-${item.id}`}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-6 py-5 text-left"
              >
                <span>
                  <span
                    className={`block font-display leading-tight font-semibold ${
                      dark ? "text-[1.5rem] text-parchment sm:text-[1.875rem]" : "text-[1.25rem] text-teal sm:text-[1.375rem]"
                    }`}
                  >
                    {item.title}
                  </span>
                  {item.summary && (
                    <span className={`mt-1 block text-base ${dark ? "text-parchment/75" : "text-ink-muted"}`}>{item.summary}</span>
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className={`relative size-5 shrink-0 ${dark ? "text-turquoise" : "text-teal"}`}
                >
                  <span className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-current" />
                  <span
                    className={`absolute top-0 left-1/2 h-full w-0.5 -translate-x-1/2 bg-current transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                      isOpen ? "scale-y-0" : ""
                    }`}
                  />
                </span>
              </button>
            </h3>
            <div
              id={`acc-panel-${item.id}`}
              role="region"
              aria-labelledby={`acc-${item.id}`}
              data-open={isOpen || undefined}
              className="accordion-panel"
            >
              <div>
                <div className="pb-6">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
