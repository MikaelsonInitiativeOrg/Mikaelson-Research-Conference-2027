import { headers } from "next/headers";
import { CONFERENCE } from "@/lib/content";

/** The address links in emails point to. Production always uses the real domain. */
export async function origin() {
  if (process.env.VERCEL_ENV === "production") return CONFERENCE.siteUrl;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
