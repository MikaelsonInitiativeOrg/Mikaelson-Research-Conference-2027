import type { Metadata } from "next";
import { Baloo_2, Inter } from "next/font/google";
import { CONFERENCE } from "@/lib/content";
import "./globals.css";

// The Institute's site sets headings in Baloo 2 and text in Inter; same here.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: ["600", "700", "800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

const SITE_URL = "https://conference.mikaelsongroup.com";
const WHEN = CONFERENCE.dateLabel ? ` ${CONFERENCE.dateLabel}.` : "";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: CONFERENCE.name, template: `%s | ${CONFERENCE.shortName}` },
  description:
    `${CONFERENCE.theme}.${WHEN} A research conference for researchers, scientists, students, health workers, engineers, religious leaders, policymakers and other contributors with work to share. Submit your research for 2027.`,
  // Explicit Open Graph tags so Meta's Sharing Debugger validates with no warnings.
  openGraph: {
    url: `${SITE_URL}/`,
    type: "website",
    title: CONFERENCE.name,
    description: `${CONFERENCE.theme}.${WHEN} Submit your research for 2027.`,
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: `${CONFERENCE.name} Banner`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: CONFERENCE.name,
    description: `${CONFERENCE.theme}.${WHEN} Submit your research for 2027.`,
    images: [`${SITE_URL}/og-image.png`],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} ${inter.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        {children}
      </body>
    </html>
  );
}
