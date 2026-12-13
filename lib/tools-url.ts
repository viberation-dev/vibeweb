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
  sort?: string;
  q?: string;
  pricing?: string;
  page?: number;
}): string {
  const search = new URLSearchParams();

  if (params.category) search.set("category", params.category);
  if (params.tag) search.set("tag", params.tag);
  if (params.sort) search.set("sort", params.sort);
  if (params.q) search.set("q", params.q);
  if (params.pricing) search.set("pricing", params.pricing);
  if (params.page && params.page > 1) search.set("page", String(params.page));

  const query = search.toString();
  return query ? `/tools?${query}` : "/tools";
}

/**
 * The directory filters that the cached listing route can serve, in a fixed
 * order so one filter set always makes one key. `q` is not among them: every
 * search is different, so caching it would only fill the cache.
 */
const CACHED_FILTERS = ["category", "tag", "sort", "pricing", "page"] as const;

/**
 * Middleware's half of caching /tools: turns a query string into a path
 * segment for /tools/directory/[key], or null when it holds a search. The
 * segment is base64url, so no tag value can need escaping on the way through.
 */
export function toolsListingKey(search: URLSearchParams): string | null {
  if (search.get("q")?.trim()) return null;
  const kept = new URLSearchParams();
  for (const name of CACHED_FILTERS) {
    const value = search.get(name);
    if (value) kept.set(name, value);
  }
  return btoa(kept.toString() || "all")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** The route's half: the key back into the filters it was made from. */
export function fromToolsListingKey(key: string): Record<string, string> {
  try {
    const text = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
    return text === "all" ? {} : Object.fromEntries(new URLSearchParams(text));
  } catch {
    // A hand-typed key is just the unfiltered directory.
    return {};
  }
}
