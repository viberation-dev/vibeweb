import type { NextConfig } from "next";

import { toolsListingRewrites } from "./lib/tools-url";

const nextConfig: NextConfig = {
  experimental: {
    // Server actions cap request bodies at 1MB by default; profile photos
    // may be up to 2MB (VIB-178), plus multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
  // beforeFiles, because /tools is a real page and would otherwise win.
  async rewrites() {
    return { beforeFiles: toolsListingRewrites(), afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
