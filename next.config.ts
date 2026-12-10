import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.0.5"],
  // The sponsor presentation is a self-contained page in public/, sent to funders by email.
  // It lives at /sponsor-deck and is kept out of search results.
  async rewrites() {
    return [{ source: "/sponsor-deck", destination: "/sponsor-deck.html" }];
  },
  async headers() {
    return ["/sponsor-deck", "/sponsor-deck.html", "/sponsor-deck/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  // The sponsors page used to be called partners; old links still land on it.
  async redirects() {
    return [
      { source: "/partners", destination: "/sponsors", permanent: true },
      // Recruitment has closed; old links and shared posts land on the volunteer page instead.
      { source: "/recruitment", destination: "/volunteer", permanent: false },
      { source: "/recruitment/:path*", destination: "/volunteer", permanent: false },
      // The admin's old one-page-per-record addresses now open the same record in the workspace.
      ...["papers", "tickets", "volunteers", "interest", "activity"].flatMap((s) => [
        { source: `/admin/${s}`, destination: `/admin?s=${s}`, permanent: false },
        { source: `/admin/${s}/:id`, destination: `/admin?s=${s}&id=:id`, permanent: false },
      ]),
    ];
  },
};

export default nextConfig;
