import type { NextConfig } from "next";

import { CACHED_FILTERS, toolsListingRedirects, toolsListingRewrites } from "./lib/tools-url";

const nextConfig: NextConfig = {
  experimental: {
    // Server actions cap request bodies at 1MB by default; profile photos
    // may be up to 2MB (VIB-178), plus multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
  async redirects() {
    return toolsListingRedirects();
  },
  // beforeFiles, because /tools is a real page and would otherwise win.
  async rewrites() {
    return { beforeFiles: toolsListingRewrites(), afterFiles: [], fallback: [] };
  },
  /*
   * Netlify's CDN leaves the query string out of its cache key unless told
   * otherwise, so without this every /tools?… URL, a search included, was
   * served the cached unfiltered directory.
   */
  async headers() {
    return [
      {
        source: "/tools",
        headers: [
          { key: "Netlify-Vary", value: `query=${[...CACHED_FILTERS, "q"].join("|")}` },
        ],
      },
    ];
  },
};

export default nextConfig;
