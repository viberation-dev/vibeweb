import type { NextConfig } from "next";

import { CACHED_FILTERS, toolsListingRewrites } from "./lib/tools-url";

const nextConfig: NextConfig = {
  experimental: {
    // Server actions cap request bodies at 1MB by default; profile photos
    // may be up to 2MB (VIB-178), plus multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
  // beforeFiles, because /tools and /blog are real pages and would otherwise win.
  async rewrites() {
    return {
      beforeFiles: [
        ...toolsListingRewrites(),
        // Anything but a number is page 1, which /blog itself serves.
        {
          source: "/blog",
          has: [{ type: "query", key: "page", value: "(?<page>\\d+)" }],
          destination: "/blog/page/:page",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  /*
   * Netlify's CDN leaves the query string out of its cache key unless told
   * otherwise, so without this every /tools?… URL, a search included, was
   * served the cached unfiltered directory. /learn needs no rule: it filters
   * in the browser, so one cached page is right for every query string.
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
        source: "/blog",
        headers: [{ key: "Netlify-Vary", value: "query=page" }],
      },
    ];
  },
};

export default nextConfig;
