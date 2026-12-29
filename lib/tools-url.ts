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

/** The directory's filters, as its URLs carry them. */
export type ToolFilters = Omit<Parameters<typeof toolsHref>[0], "page">;

/**
 * Filters to set, or clear with null: undefined is lost on the way from a
 * server component to the browser. Tags stack, so they go one at a time.
 */
export type ToolFilterChange = {
  [Key in keyof ToolFilters]?: ToolFilters[Key] | null;
} & {
  addTag?: string;
  removeTag?: string;
};

/** `filters` with one change made and the rest kept. */
export function changeFilters(
  filters: ToolFilters,
  { addTag, removeTag, ...change }: ToolFilterChange,
): ToolFilters {
  const next = Object.fromEntries(
    Object.entries({ ...filters, ...change }).filter(([, value]) => value),
  ) as ToolFilters;
  const tags = parseTags(`${next.tag ?? ""},${addTag ?? ""}`).filter(
    (t) => t !== removeTag,
  );
  return { ...next, tag: tags.join(",") || undefined };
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

/** A tool page's model pick, the query keys its cached path is built from. */
export const TOOL_PAGE_FILTERS = ["model", "for"] as const;

/**
 * next.config rewrites for a tool page's model pick: /tools/x?model=y&for=z
 * to /tools/x/directory/for/z/model/y, one cached page per pick.
 *
 * Not listingRewrites: a model id has a slash in it (`anthropic/claude-…`),
 * so `model` takes any value and goes last, where fromToolPagePath reads
 * every remaining segment back into it.
 */
export function toolPageRewrites() {
  const model = { type: "query" as const, key: "model", value: "(?<model>.+)" };
  const use = { type: "query" as const, key: "for", value: "(?<for>[^/]+)" };
  const base = "/tools/:slug/directory";
  return [
    { source: "/tools/:slug", has: [model, use], destination: `${base}/for/:for/model/:model` },
    {
      source: "/tools/:slug",
      has: [model],
      missing: [{ type: "query" as const, key: "for" }],
      destination: `${base}/model/:model`,
    },
    {
      source: "/tools/:slug",
      has: [use],
      missing: [{ type: "query" as const, key: "model" }],
      destination: `${base}/for/:for`,
    },
  ];
}

/** Where toolPageRewrites serves a pick from, for going there directly. */
export function toolPagePath(basePath: string, model: string, use?: string): string {
  return `${basePath}/directory${use ? `/for/${use}` : ""}/model/${model}`;
}

/** The route's half of toolPageRewrites. */
export function fromToolPagePath(segments: string[] = []): {
  model?: string;
  for?: string;
} {
  const parts = segments.map(safeDecode);
  const at = (key: string) => parts.indexOf(key);
  return {
    for: at("for") === 0 ? parts[1] : undefined,
    model: at("model") >= 0 ? parts.slice(at("model") + 1).join("/") || undefined : undefined,
  };
}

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
 * `uncached` names query keys that keep a request on `source` itself.
 */
export function listingRewrites(
  source: string,
  keys: readonly string[],
  uncached: readonly string[] = [],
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
  });
}

/**
 * The way back: anyone who opens the internal /tools/directory address goes
 * to /tools, filters included. That route cannot read a query, so a search
 * there showed every tool. Next checks redirects against the address asked
 * for, not against a rewrite's destination, so the two do not loop, and it
 * carries the rest of the query (`q` included) over by itself.
 */
export function toolsListingRedirects() {
  return toolsListingRewrites().map(({ has, destination }) => ({
    source: destination,
    destination: has.length
      ? `/tools?${has.map(({ key }) => `${key}=:${key}`).join("&")}`
      : "/tools",
    permanent: true,
  }));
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
