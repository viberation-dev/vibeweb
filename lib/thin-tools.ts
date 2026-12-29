/*
 * Which tool and skill pages have too little of our own writing to put in
 * front of Google. AdSense turned the site down for "Low value content" on
 * 2026-12-29, when most tool descriptions were under 50 words.
 *
 * A thin page still works for visitors. It is noindexed, left out of
 * sitemap.xml and carries no ads, and all three undo themselves once its
 * description is long enough.
 *
 * Pure and alias-free, so it runs under plain `node --test`.
 */

/** Words of description a page needs. A floor, not a target: aim for 300. */
export const MIN_TOOL_WORDS = 150;

export function isThinTool(tool: { description: string | null }): boolean {
  const words = tool.description?.match(/\S+/g)?.length ?? 0;
  return words < MIN_TOOL_WORDS;
}
