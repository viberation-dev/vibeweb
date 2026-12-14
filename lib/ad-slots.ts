/*
 * The AdSense ad units placed by hand on the blog and tools pages, on top of
 * auto ads. Each can be switched off from /admin/settings (super admin only);
 * `site_settings.ad_slots` stores only the switches, and a slot missing from
 * it is on.
 *
 * Pure and alias-free, so it runs under plain `node --test`.
 */

/** Ad unit IDs (data-ad-slot) from AdSense → Ads → By ad unit. */
export const AD_UNITS = {
  display: "9397651788",
  inArticle: "9912657109",
} as const;
export type AdUnitKind = keyof typeof AD_UNITS;

export const AD_SLOTS = [
  {
    id: "blog-index-list",
    label: "Blog index, below the post list",
    unit: "display",
  },
  {
    id: "blog-post-in-article",
    label: "Blog post, after the 3rd paragraph",
    unit: "inArticle",
  },
  { id: "blog-post-end", label: "Blog post, end of post", unit: "display" },
  {
    id: "tools-index-rows",
    label: "Tools index, every 2nd category row",
    unit: "display",
  },
  {
    id: "tool-detail-body",
    label: "Tool page, after Key info",
    unit: "display",
  },
  {
    id: "tool-detail-sidebar",
    label: "Tool page, sidebar (desktop only)",
    unit: "display",
  },
] as const satisfies readonly { id: string; label: string; unit: AdUnitKind }[];

export type AdSlotId = (typeof AD_SLOTS)[number]["id"];

/** Narrows the stored jsonb to { slotId: false } entries; anything else is ignored. */
export function parseAdSlots(
  value: unknown,
): Partial<Record<AdSlotId, boolean>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Partial<Record<AdSlotId, boolean>> = {};
  for (const { id } of AD_SLOTS) {
    const v = (value as Record<string, unknown>)[id];
    if (typeof v === "boolean") out[id] = v;
  }
  return out;
}

export function isAdSlotOn(stored: unknown, id: AdSlotId): boolean {
  return parseAdSlots(stored)[id] !== false;
}

/** Form → stored value: a checkbox is present only when ticked. */
export function adSlotsFromForm(form: {
  has(name: string): boolean;
}): Record<AdSlotId, boolean> {
  return Object.fromEntries(
    AD_SLOTS.map(({ id }) => [id, form.has(`ad_slot_${id}`)]),
  ) as Record<AdSlotId, boolean>;
}

/** Splits text into blank-line-separated paragraphs, for the in-article slot. */
export function splitAfterParagraph(body: string, n: number): [string, string] {
  const parts = body.split(/(\n\s*\n)/);
  // parts alternates paragraph, separator; paragraph k sits at index 2k.
  const cut = 2 * n - 1;
  if (parts.length <= cut + 1) return [body, ""];
  return [parts.slice(0, cut).join(""), parts.slice(cut + 1).join("")];
}
