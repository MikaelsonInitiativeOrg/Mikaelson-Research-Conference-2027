import type { ReactNode } from "react";

type ShapeProps = { className?: string; color?: string };

/** Twelve-point burst. */
export function Burst({ className, color = "var(--yellow)" }: ShapeProps) {
  const points = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 38 : 50;
    const a = (Math.PI * 2 * i) / 24;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      <polygon points={points} fill={color} />
    </svg>
  );
}

/** Four-lobed clover. */
export function Clover({ className, color = "var(--turquoise)" }: ShapeProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className} fill={color}>
      <circle cx="30" cy="30" r="26" />
      <circle cx="70" cy="30" r="26" />
      <circle cx="30" cy="70" r="26" />
      <circle cx="70" cy="70" r="26" />
      <rect x="30" y="30" width="40" height="40" />
    </svg>
  );
}

/** Two leaning pills. */
export function Twin({ className, color = "var(--lagoon)" }: ShapeProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className} fill={color}>
      <rect x="8" y="26" width="62" height="34" rx="17" transform="rotate(-38 39 43)" />
      <rect x="30" y="42" width="62" height="34" rx="17" transform="rotate(-38 61 59)" />
    </svg>
  );
}

/** Small pill inside a button holding an up-right arrow. */
export function ArrowBadge({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-6 w-9 items-center justify-center rounded-full ${tone === "light" ? "bg-paper text-teal" : "bg-teal text-paper"}`}
    >
      <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 9 9 2M3.5 2H9v5.5" />
      </svg>
    </span>
  );
}

export function Pill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex min-h-9 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
