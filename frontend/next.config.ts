import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The "Om" page is a static file in public/om/index.html
  async rewrites() {
    return [{ source: "/om", destination: "/om/index.html" }, { source: "/om/", destination: "/om/index.html" }];
  },
};

export default nextConfig;
