import type { NextConfig } from "next";

import {
  CACHED_FILTERS,
  listingRewrites,
  SKILL_CACHED_FILTERS,
  TOOL_PAGE_FILTERS,
  toolPageRewrites,
  toolsListingRedirects,
  toolsListingRewrites,
} from "./lib/tools-url";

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
    return {
      beforeFiles: [
        ...toolsListingRewrites(),
        // As on /tools, a search stays on /skills and renders per request.
        ...listingRewrites("/skills", SKILL_CACHED_FILTERS, ["q"]),
        ...toolPageRewrites(),
        // A value with a slash matches nothing and renders per request.
        {
          source: "/compare",
          has: [{ type: "query" as const, key: "tools", value: "(?<tools>[^/]+)" }],
          destination: "/compare/workbench/:tools",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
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
      {
        source: "/skills",
        headers: [{ key: "Netlify-Vary", value: `query=${[...SKILL_CACHED_FILTERS, "q"].join("|")}` }],
      },
      { source: "/compare", headers: [{ key: "Netlify-Vary", value: "query=tools" }] },
      {
        source: "/tools/:slug",
        headers: [{ key: "Netlify-Vary", value: `query=${TOOL_PAGE_FILTERS.join("|")}` }],
      },
    ];
  },
};

export default nextConfig;
