import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The sponsors page used to be called partners; old links still land on it.
  async redirects() {
    return [
      { source: "/partners", destination: "/sponsors", permanent: true },
      // The admin's old one-page-per-record addresses now open the same record in the workspace.
      ...["papers", "tickets", "volunteers", "interest", "activity"].flatMap((s) => [
        { source: `/admin/${s}`, destination: `/admin?s=${s}`, permanent: false },
        { source: `/admin/${s}/:id`, destination: `/admin?s=${s}&id=:id`, permanent: false },
      ]),
    ];
  },
};

export default nextConfig;
