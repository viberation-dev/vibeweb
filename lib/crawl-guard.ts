/**
 * Keeps scrapers off the uncacheable corners of /tools and /skills.
 *
 * Every mix of category, use case, tag and pricing is its own /tools URL, and
 * each tool page has a ?model= and ?for= variant per model. That is thousands
 * of pages, and a page nobody has asked for yet is a server render. On
 * 2026-12-21 a scraper on residential proxies walked them all and spent 74
 * Netlify credits in a day. /skills mixes its filters the same way.
 *
 * So these URLs are only rendered for a browser that has run JavaScript (the
 * root layout sets JS_COOKIE) or a signed-in member. A crawler that says it is
 * one is sent to the one-filter page. Anything else gets checkPage, answered
 * at the edge: the redirect alone still cost a render each time, and on
 * 2026-12-30 a scraper posing as Chrome followed it about 1,500 times.
 */
export const JS_COOKIE = "vb_js";

/** Most important first: the one kept when a URL is trimmed. */
const LISTING_FILTERS: Record<string, readonly string[]> = {
  "/tools": ["category", "use", "tag", "pricing"],
  "/skills": ["category", "use", "agent", "creator"],
};

/** The cheaper URL to send a cookieless client to, or null to let it through. */
export function crawlTrimmed(url: URL): URL | null {
  const path = url.pathname;
  const listing = LISTING_FILTERS[path];

  if (listing) {
    const present = listing.filter((key) => url.searchParams.get(key));
    // `?tag=a,b` is a combination too: each extra tag is another filter.
    const tags = (url.searchParams.get("tag") ?? "").split(",").filter(Boolean);
    const filters = present.length + Math.max(tags.length - 1, 0);
    // `?saved=1` renders per request, and a cookieless client has none saved.
    if (filters < 2 && !url.searchParams.has("saved")) return null;
    const trimmed = new URL(path, url);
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

/** Search engines and link previews name themselves; browsers never do this. */
export function isDeclaredBot(userAgent: string | null): boolean {
  return /bot|crawl|spider|slurp|facebookexternalhit|preview|embed|whatsapp/i.test(
    userAgent ?? "",
  );
}

/**
 * A page that sets JS_COOKIE and reloads, so a real browser's first visit
 * opens the filters it asked for. Without cookies it goes to `fallback`
 * instead of reloading forever; without JavaScript there is a link.
 */
export function checkPage(fallback: URL): string {
  const href = (fallback.pathname + fallback.search)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta name="color-scheme" content="light dark"><title>Viberation</title></head><body><noscript><a href="${href}">Continue to Viberation</a></noscript><a id="f" href="${href}" hidden></a><script>document.cookie="${JS_COOKIE}=1;path=/;max-age=31536000;samesite=lax";if(/(?:^|; )${JS_COOKIE}=1/.test(document.cookie))location.reload();else location.replace(document.getElementById("f").href)</script></body></html>`;
}
