import type { Metadata } from "next";
import { Baloo_2, Inter } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CONFERENCE } from "@/lib/content";
import "./globals.css";

// The Institute's site sets headings in Baloo 2 and text in Inter; same here.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: ["600", "700", "800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: CONFERENCE.name, template: `%s | ${CONFERENCE.shortName}` },
  description:
    "A research conference for researchers, scientists, students, doctors, engineers, religious leaders, politicians and everyone else with work to share. Submit your research for 2027.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} ${inter.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-teal focus:px-5 focus:py-3 focus:text-parchment"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
