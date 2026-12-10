import type { Metadata } from "next";
import Link from "next/link";
import { RequestedPath } from "@/components/requested-path";
import { ArrowBadge } from "@/components/shapes";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ButtonLink } from "@/components/ui/button";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

// Where a lost visitor most likely meant to go.
const SHELVES = [
  { href: "/tracks", label: "The eight tracks" },
  { href: "/programme", label: "Programme" },
  { href: "/speakers", label: "Speakers" },
  { href: "/tickets", label: "Tickets" },
  { href: "/volunteer", label: "Volunteer" },
];

/**
 * The 404. A dead link is a citation that leads nowhere, so the page shows the catalogue card for
 * a paper that was never filed, under the very address the visitor typed.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="flex flex-1 items-center bg-parchment-soft px-4 py-16 sm:py-24"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(0 62 69 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(0 62 69 / 0.05) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      >
        {/* On a phone the card follows the buttons, so the stamp lands where it can be seen. */}
        <div className="mx-auto grid w-full max-w-6xl gap-x-20 gap-y-12 lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[auto_auto]">
          <div className="lg:self-end">
            <h1 className="font-display text-[2.75rem] leading-[1.02] font-bold text-teal sm:text-[4.25rem]">
              What do you think you&rsquo;d find here?
            </h1>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-muted">
              Whatever it was, it isn&rsquo;t on this shelf. The link may be old, or the page may have moved. Or it is
              research nobody has written yet, and that could be yours.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/submit" variant="highlight" className="pr-3">
                Submit your research <ArrowBadge tone="dark" />
              </ButtonLink>
              <ButtonLink href="/" variant="outline">
                Go to the home page
              </ButtonLink>
            </div>
          </div>

          {/* The catalogue card. */}
          <div className="relative mx-auto w-full max-w-md lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:self-center">
            <div className={`${styles.card} relative rounded-md border border-teal/15 bg-paper p-6 shadow-[0_18px_40px_-24px_rgb(0_62_69/0.45)] sm:p-8`}>
              <div className="flex items-baseline justify-between border-b-2 border-lagoon/60 pb-3">
                <p className="font-display text-lg font-bold text-teal">Conference catalogue</p>
                <p className="text-sm text-ink-muted tabular-nums">No. 404</p>
              </div>
              <dl className={`${styles.ruled} mt-1 grid grid-cols-[6.5rem_1fr] text-[0.95rem] leading-[2.25rem]`}>
                <dt className="text-ink-muted">Requested</dt>
                <dd className="font-medium text-teal"><RequestedPath /></dd>
                <dt className="text-ink-muted">Author</dt>
                <dd className="text-ink">Unknown</dd>
                <dt className="text-ink-muted">Filed under</dt>
                <dd className="text-ink">Nowhere yet</dd>
                <dt className="text-ink-muted">Pages</dt>
                <dd className="text-ink">None written</dd>
                <dt className="text-ink-muted">Shelf</dt>
                <dd className="text-ink">Empty</dd>
              </dl>

              <div
                aria-hidden="true"
                className={`${styles.stamp} pointer-events-none absolute right-4 bottom-8 rounded-lg border-[3px] border-double border-teal/80 px-4 py-1.5 font-display text-2xl font-extrabold tracking-wide text-teal/80 mix-blend-multiply sm:right-8`}
              >
                NOT FOUND
              </div>
            </div>
          </div>

          <nav aria-label="Popular pages" className="lg:col-start-1 lg:row-start-2">
              <h2 className="text-sm font-semibold text-teal">Or try one of these</h2>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                {SHELVES.map((s) => (
                  <li key={s.href}>
                    <Link href={s.href} className="text-[0.95rem] text-lagoon underline decoration-lagoon/30 underline-offset-4 hover:decoration-lagoon">
                      {s.label}
                    </Link>
                  </li>
                ))}
              </ul>
          </nav>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
