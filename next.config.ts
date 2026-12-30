import type { NextConfig } from "next";

import { listPublicFiles } from "./lib/public-files";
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
  // Inlined only where it is read: the staff media library.
  env: { PUBLIC_MEDIA_FILES: JSON.stringify(listPublicFiles()) },
  experimental: {
    // Server actions cap request bodies at 1MB by default; profile photos
    // may be up to 2MB (VIB-178), plus multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
  async redirects() {
    return [
      ...toolsListingRedirects(),
      // The feedback page is now part of the contact form.
      { source: "/feedback", destination: "/contact", permanent: true },
      // Two short skill pieces merged into the longer guides on the same subject.
      { source: "/learn/what-an-agent-skill-is", destination: "/learn/skills-explained", permanent: true },
      { source: "/learn/writing-your-first-skill", destination: "/learn/writing-skills", permanent: true },
      // Google closed Jules at the end of 2026 and points people to Antigravity.
      { source: "/tools/jules", destination: "/tools/google-antigravity", permanent: true },
    ];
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
