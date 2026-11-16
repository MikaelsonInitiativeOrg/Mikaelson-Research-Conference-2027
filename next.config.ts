import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The sponsors page used to be called partners; old links still land on it.
  async redirects() {
    return [{ source: "/partners", destination: "/sponsors", permanent: true }];
  },
};

export default nextConfig;
