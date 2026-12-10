"use client";

import { usePathname } from "next/navigation";

/** The address the visitor asked for, as they typed it, for the 404's catalogue card. */
export function RequestedPath() {
  const pathname = usePathname() ?? "/";
  let shown = pathname;
  try {
    shown = decodeURIComponent(pathname);
  } catch {
    // A malformed address: show it as it came.
  }
  return <span className="break-all">{shown}</span>;
}
