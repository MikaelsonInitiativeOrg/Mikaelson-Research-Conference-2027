import Image from "next/image";
import Link from "next/link";
import { WovenBand } from "@/components/pattern";
import { CONFERENCE } from "@/lib/content";

const circle =
  "inline-flex size-20 items-center justify-center rounded-full bg-paper text-teal transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] sm:size-24";

export function SiteFooter() {
  return (
    <footer className="on-dark bg-teal-panel text-parchment">
      <WovenBand />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-16 text-center">
        <div className="flex items-center gap-3">
          <Image src="/logos/mark-dark.svg" alt="" width={44} height={44} />
          <p className="font-display text-2xl leading-tight font-bold sm:text-3xl">{CONFERENCE.host}</p>
        </div>

        <div className="mt-10 flex gap-5">
          <a href={`mailto:${CONFERENCE.email}`} className={circle}>
            <span className="sr-only">Email the Institute</span>
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </a>
          <a href={CONFERENCE.instituteUrl} className={circle}>
            <span className="sr-only">Visit the Institute&apos;s website</span>
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c3 3.2 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18" />
            </svg>
          </a>
        </div>

        <nav aria-label="Conference" className="mt-10 flex flex-wrap justify-center gap-x-7 gap-y-3 text-base">
          <Link href="/submit" className="hover:text-turquoise">Submit research</Link>
          <Link href="/programme" className="hover:text-turquoise">Programme</Link>
          <Link href="/tracks" className="hover:text-turquoise">Tracks</Link>
          <Link href="/speakers" className="hover:text-turquoise">Speakers</Link>
          <Link href="/sponsors" className="hover:text-turquoise">Sponsors</Link>
          <Link href="/tickets" className="hover:text-turquoise">Tickets</Link>
          <Link href="/team" className="hover:text-turquoise">Team</Link>
          <Link href="/volunteer" className="hover:text-turquoise">Volunteer</Link>
          <Link href="/#faq" className="hover:text-turquoise">Questions</Link>
        </nav>

        <p className="mt-8 text-sm text-parchment/60">
          {CONFERENCE.name}, on the theme &ldquo;{CONFERENCE.theme}&rdquo;. Part of the Mikaelson Community Development and Tech Initiative.
        </p>
      </div>
    </footer>
  );
}
