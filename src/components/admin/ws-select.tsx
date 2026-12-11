import type { SelectHTMLAttributes } from "react";

/**
 * The admin's dropdown. The browser's own arrow ignores padding, sits against the edge and is hard
 * to see on the dark panel, so it is hidden and replaced with a chevron inset like the text. The
 * select fills its wrapper, so size it with `wrapClassName` (width, shrink) rather than on the select.
 */
export function WsSelect({
  className = "",
  wrapClassName = "w-full",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { wrapClassName?: string }) {
  return (
    <span className={`relative inline-flex min-w-0 ${wrapClassName}`}>
      <select
        {...props}
        className={`h-9 w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border border-ws-line-strong bg-ws-bg py-0 pr-8 pl-3 text-[15px] text-ws-text shadow-[0_1px_0_rgb(0_0_0/0.03)] hover:border-ws-line-strong focus:border-ws-accent focus:ring-2 focus:ring-ws-accent/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${className}`}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ws-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );
}
