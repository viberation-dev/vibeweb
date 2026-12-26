/*
 * Alias-free and dependency-free so it runs under plain `node --test`, like
 * lib/changelog.ts.
 */

/** `collections.category`, in the order the filter chips show them. */
export const COLLECTION_CATEGORIES = [
  { value: "starter", label: "Start a project" },
  { value: "coding", label: "Coding & Agents" },
  { value: "growth", label: "Marketing & Growth" },
  { value: "opensource", label: "Open Source" },
  { value: "design", label: "Design & Video" },
] as const;

/**
 * The collection in the spotlight on /collections. By slug, not
 * `is_featured`: that flag picks the home feed's three.
 */
export const SPOTLIGHT_SLUG = "solo-saas-launch-stack";

export type CollectionFilter = { category: string | null; query: string };

/** Whether a collection survives the chips and the search box. */
export function matchesCollection(
  item: { category: string | null; text: string },
  { category, query }: CollectionFilter,
): boolean {
  if (category && item.category !== category) return false;
  const text = item.text.toLowerCase();
  // Every word, in any order: "video launch" finds "Launch Video Studio".
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** "Dec 2026". UTC, so server and reader agree on the month. */
export function monthLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Whether a tool's pricing tier lets you begin without paying. */
export function isFreeToStart(pricingTier: string | null): boolean {
  return ["Free", "Freemium", "Open source"].includes(pricingTier ?? "");
}
