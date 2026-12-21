/**
 * Keeps scrapers off the uncacheable corners of /tools.
 *
 * Every mix of category, use case, tag and pricing is its own /tools URL, and
 * each tool page has a ?model= and ?for= variant per model. That is thousands
 * of pages, and a page nobody has asked for yet is a server render. On
 * 2026-12-21 a scraper on residential proxies walked them all and spent 74
 * Netlify credits in a day.
 *
 * So these URLs are only rendered for a browser that has run JavaScript (the
 * root layout sets JS_COOKIE) or a signed-in member. Anyone else is sent to
 * the one-filter page, which is cached.
 */
export const JS_COOKIE = "vb_js";

/** Most important first: the one kept when a URL is trimmed. */
const TOOLS_FILTERS = ["category", "use", "tag", "pricing"] as const;

/** The cheaper URL to send a cookieless client to, or null to let it through. */
export function crawlTrimmed(url: URL): URL | null {
  const path = url.pathname;

  if (path === "/tools") {
    const present = TOOLS_FILTERS.filter((key) => url.searchParams.get(key));
    // `?tag=a,b` is a combination too: each extra tag is another filter.
    const tags = (url.searchParams.get("tag") ?? "").split(",").filter(Boolean);
    const filters = present.length + Math.max(tags.length - 1, 0);
    // `?saved=1` renders per request, and a cookieless client has none saved.
    if (filters < 2 && !url.searchParams.has("saved")) return null;
    const trimmed = new URL("/tools", url);
    const first = present[0];
    if (first) {
      trimmed.searchParams.set(
        first,
        first === "tag" ? tags[0] : url.searchParams.get(first)!,
      );
    }
    return trimmed;
  }

  if (
    /^\/tools\/[^/]+$/.test(path) &&
    (url.searchParams.has("model") || url.searchParams.has("for"))
  ) {
    return new URL(path, url);
  }

  return null;
}
