/**
 * `?tag=` holds one or more tag slugs, comma-separated: `?tag=react,testing`
 * shows tools with every one of them. Sorted and de-duplicated, so the same
 * set is always the same URL and the same cached page.
 */
export function parseTags(value?: string): string[] {
  const slugs = (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set(slugs)].sort();
}

/** `?tag=` with `slug` added, or removed when it is already there. */
export function toggleTag(
  value: string | undefined,
  slug: string,
): string | undefined {
  const tags = parseTags(value);
  const next = tags.includes(slug)
    ? tags.filter((t) => t !== slug)
    : [...tags, slug];
  return parseTags(next.join(",")).join(",") || undefined;
}

/**
 * Builds `/tools?...` URLs.
 *
 * Shared by the filter chips and the pager so there is one place that knows
 * the directory's query-string shape. Empty params are dropped, and `page`
 * is omitted at page 1, so the canonical URL for the unfiltered first page
 * stays a bare `/tools`.
 */
export function toolsHref(params: {
  category?: string;
  tag?: string;
  use?: string;
  sort?: string;
  q?: string;
  pricing?: string;
  page?: number;
  /** Only the reader's saved tools (`?saved=1`). */
  saved?: boolean;
}): string {
  const search = new URLSearchParams();

  if (params.category) search.set("category", params.category);
  if (params.tag) search.set("tag", params.tag);
  if (params.use) search.set("use", params.use);
  if (params.sort) search.set("sort", params.sort);
  if (params.q) search.set("q", params.q);
  if (params.pricing) search.set("pricing", params.pricing);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  if (params.saved) search.set("saved", "1");

  const query = search.toString();
  return query ? `/tools?${query}` : "/tools";
}

/**
 * The directory filters the cached listing can serve, in the fixed order
 * they take in its path. `q` and `saved` are not among them: every search is
 * different, so caching it would only fill the cache, and saved tools are
 * one reader's own.
 */
export const CACHED_FILTERS = [
  "category",
  "tag",
  "use",
  "sort",
  "pricing",
  "page",
] as const;

/** The /skills filters, in the order of their cached path under /skills/directory. */
export const SKILL_CACHED_FILTERS = ["category", "agent", "creator", "use"] as const;

/**
 * next.config rewrites that serve /tools?… from /tools/directory/…, one
 * cached page per filter set, with the /tools URL kept in the browser.
 *
 * One rule per subset of the filters: a rule matches only when exactly its
 * filters are present and `q` is not, so a search stays on /tools. These are
 * config rewrites rather than middleware ones on purpose: Next re-matches the
 * route for a config rewrite and serves the cached page, but treats a
 * middleware rewrite to a dynamic route as uncacheable.
 */
export function toolsListingRewrites() {
  return listingRewrites("/tools", CACHED_FILTERS, ["q", "saved"]);
}

/**
 * The same rules for any listing: `source?a=1&b=2` to `source/directory/a/1/b/2`.
 * `uncached` names query keys that keep a request on `source` itself. The
 * no-filter rule is left out when `source` is cacheable on its own.
 */
export function listingRewrites(
  source: string,
  keys: readonly string[],
  uncached: readonly string[] = [],
  { includeBare = true } = {},
) {
  return Array.from({ length: 2 ** keys.length }, (_, mask) => {
    const used = keys.filter((_, i) => mask & (1 << i));
    const unused = keys.filter((name) => !used.includes(name));
    return {
      source,
      has: used.map((key) => ({
        type: "query" as const,
        key,
        // A value with a slash would split into two path segments, so it
        // matches no rule and renders per request on /tools instead.
        value: `(?<${key}>[^/]+)`,
      })),
      missing: [...unused, ...uncached].map((key) => ({
        type: "query" as const,
        key,
      })),
      destination: [
        `${source}/directory`,
        ...used.map((key) => `${key}/:${key}`),
      ].join("/"),
    };
  }).filter((rule) => includeBare || rule.has.length > 0);
}

/** The route's half: `["category", "ides", "page", "2"]` back into filters. */
export function fromToolsListingPath(
  segments: string[] = [],
): Record<string, string> {
  return fromListingPath(CACHED_FILTERS, segments);
}

/** fromToolsListingPath for any listing's keys. */
export function fromListingPath(
  keys: readonly string[],
  segments: string[] = [],
): Record<string, string> {
  const filters: Record<string, string> = {};
  for (let i = 0; i + 1 < segments.length; i += 2) {
    const [key, value] = [segments[i], segments[i + 1]];
    if (keys.includes(key))
      // Path segments arrive still encoded: `design%2Cfrontend` for two tags.
      filters[key] = safeDecode(value);
  }
  return filters;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
