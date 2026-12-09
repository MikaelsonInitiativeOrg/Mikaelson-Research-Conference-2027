import type { SelectHTMLAttributes } from "react";

/**
 * A dropdown that matches the site's text fields. The browser's own arrow ignores the field's
 * padding and sits against the rounded edge, so it is hidden and replaced with a chevron that has
 * the same inset as the text. The options list itself still opens the device's native picker.
 */
export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative mt-2">
      <select
        {...props}
        className={`min-h-12 w-full min-w-0 cursor-pointer appearance-none rounded-2xl border border-teal/25 bg-paper py-2 pr-12 pl-4 text-base text-ink transition-colors duration-150 hover:border-teal/60 aria-[invalid]:border-[#a3261b] ${className}`}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-teal"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
