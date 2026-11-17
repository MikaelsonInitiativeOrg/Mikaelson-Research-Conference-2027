"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/papers", label: "Papers" },
  { href: "/admin/tickets", label: "Tickets" },
  { href: "/admin/interest", label: "Interest list" },
  { href: "/admin/activity", label: "Activity" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="mx-auto max-w-6xl overflow-x-auto px-4">
      <ul className="flex gap-1">
        {LINKS.map((l) => {
          const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center border-b-[3px] px-3 text-[0.95rem] font-semibold whitespace-nowrap transition-colors duration-150 ${
                  active ? "border-yellow text-paper" : "border-transparent text-parchment/75 hover:text-paper"
                }`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
