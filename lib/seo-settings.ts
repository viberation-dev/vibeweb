/**
 * SEO & Indexing settings: what search engines and AI crawlers are told
 * about the whole site. Validation is in lib/validation/settings.ts; this
 * file is what the settings page needs in the browser.
 */
export const ROBOTS_OPTIONS = [
  { id: "index, follow", hint: "Search engines can list the site. Normal." },
  { id: "noindex, follow", hint: "Pages drop out of search. Links are still followed." },
  { id: "noindex, nofollow", hint: "Pages drop out of search and links are ignored." },
] as const;

export type RobotsDirective = (typeof ROBOTS_OPTIONS)[number]["id"];

export type SeoSettings = {
  /** Browser tab and search title, with %s for the page's own name. */
  titleTemplate: string;
  /** For pages that have no description of their own. */
  description: string;
  robots: RobotsDirective;
  /** With the @, or empty for none. */
  xHandle: string;
  sitemap: boolean;
  llms: boolean;
  jsonLd: boolean;
};

export const SEO_LIMITS = { titleTemplate: 60, description: 160 } as const;

/** What the site does with nothing saved. The title follows the brand name. */
export function defaultSeo(brandName: string): SeoSettings {
  return {
    titleTemplate: `%s · ${brandName}`,
    description:
      "A curated AI tool library, role-aware guides, and a place to keep what works. Everything a vibe coder needs to ship something real.",
    robots: "index, follow",
    xHandle: "@viberation",
    sitemap: true,
    llms: true,
    jsonLd: true,
  };
}

const SEO_KEYS = Object.keys(defaultSeo("")) as (keyof SeoSettings)[];

/** Only what differs from the defaults, which is what gets stored. */
export function seoOverrides(seo: SeoSettings, brandName: string): Partial<SeoSettings> {
  const stock = defaultSeo(brandName);
  return Object.fromEntries(
    SEO_KEYS.filter((key) => seo[key] !== stock[key]).map((key) => [key, seo[key]]),
  );
}

export const sameSeo = (a: SeoSettings, b: SeoSettings) =>
  SEO_KEYS.every((key) => a[key] === b[key]);

const SEO_LABELS: Record<keyof SeoSettings, string> = {
  titleTemplate: "Title template",
  description: "Default description",
  robots: "Robots directive",
  xHandle: "X handle",
  sitemap: "sitemap.xml",
  llms: "llms.txt",
  jsonLd: "JSON-LD",
};

const seoText = (value: string | boolean) =>
  typeof value === "boolean" ? (value ? "on" : "off") : value || "none";

/** What a save changed, for the history. Empty when nothing did. */
export function describeSeoChange(before: SeoSettings, after: SeoSettings): string {
  return SEO_KEYS.filter((key) => before[key] !== after[key])
    .map((key) => `${SEO_LABELS[key]}: ${seoText(before[key])} to ${seoText(after[key])}`)
    .join("; ");
}

export const isIndexed = (robots: RobotsDirective) => robots === "index, follow";

/** Asked before a save or a restore that takes the site out of search. */
export const NOINDEX_WARNING =
  "This asks Google and other search engines to remove the whole site from their results. Getting back in can take weeks. Continue?";

/** A page title in the template, as Next.js fills it in. */
export const fillTitle = (template: string, page: string) => template.split("%s").join(page);
