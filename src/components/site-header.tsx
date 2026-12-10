"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowBadge } from "@/components/shapes";
import { ButtonLink } from "@/components/ui/button";

const LINKS = [
  { href: "/#capacities", label: "Who it's for" },
  { href: "/programme", label: "Programme" },
  { href: "/tracks", label: "Tracks" },
  { href: "/speakers", label: "Speakers" },
  { href: "/team", label: "Team" },
  { href: "/sponsors", label: "Sponsors" },
  { href: "/tickets", label: "Tickets" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <header className="sticky top-3 z-40 px-4">
      <div
        ref={wrapRef}
        className="relative mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full border border-teal/10 bg-paper/85 py-2 pr-2 pl-3.5 backdrop-blur-md sm:gap-4 sm:pl-4"
      >
        <Link href="/" className="flex min-w-0 items-center gap-2 rounded-full pr-1 sm:gap-3 sm:pr-2">
          <Image src="/logos/mark-light.svg" alt="" width={32} height={32} priority className="shrink-0" />
          <span className="font-display truncate text-sm leading-none font-bold text-teal sm:text-lg">
            <span className="sr-only">Mikaelson Institute </span>Research Conference <span className="text-lagoon">2027</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-5 whitespace-nowrap xl:flex 2xl:gap-6">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-teal aria-[current]:font-semibold aria-[current]:text-teal"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden sm:block">
            <ButtonLink href="/submit" variant="highlight" className="pr-3">
              Submit research <ArrowBadge tone="dark" />
            </ButtonLink>
          </span>
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-teal/20 text-teal transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] xl:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
              <rect x="1" y="3" width="16" height="2" />
              <rect x="1" y="8" width="11" height="2" />
              <rect x="1" y="13" width="14" height="2" />
            </svg>
          </button>
        </div>

        <div
          id="mobile-menu"
          data-open={open || undefined}
          aria-hidden={!open}
          inert={!open ? true : undefined}
          className="menu-pop absolute top-full right-0 mt-2 w-[min(17rem,calc(100vw-2rem))] rounded-3xl border border-teal/10 bg-parchment-soft p-3 shadow-[0_18px_40px_-18px_rgb(0_62_69/0.45)] xl:hidden"
        >
          <nav aria-label="Menu" className="flex flex-col">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-base font-medium text-ink hover:bg-parchment aria-[current]:bg-parchment aria-[current]:font-semibold aria-[current]:text-teal"
              >
                {link.label}
              </Link>
            ))}
            <ButtonLink href="/submit" variant="highlight" className="mt-2" onClick={() => setOpen(false)}>
              Submit research
            </ButtonLink>
          </nav>
        </div>
      </div>
    </header>
  );
}
