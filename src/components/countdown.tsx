"use client";

import { useEffect, useState } from "react";

/** Counts down to the opening day. Only rendered once a date is set in content.ts. */
export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const left = Math.max(0, new Date(to).getTime() - (now ?? new Date(to).getTime()));
  const parts = [
    { label: "days", value: Math.floor(left / 86_400_000) },
    { label: "hours", value: Math.floor(left / 3_600_000) % 24 },
    { label: "minutes", value: Math.floor(left / 60_000) % 60 },
    { label: "seconds", value: Math.floor(left / 1000) % 60 },
  ];

  return (
    <div role="timer" aria-label="Time until the conference opens" className="flex justify-center gap-3 sm:gap-5">
      {parts.map((part) => (
        <div key={part.label} className="w-20 rounded-3xl bg-teal px-2 py-4 text-center sm:w-28">
          <div className="font-display text-[2rem] leading-none font-bold text-yellow tabular-nums sm:text-[3rem]">
            {now === null ? "–" : String(part.value).padStart(2, "0")}
          </div>
          <div className="mt-1 text-sm text-parchment/80">{part.label}</div>
        </div>
      ))}
    </div>
  );
}
