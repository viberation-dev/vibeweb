/*
 * Starter texts for the staff editors (Site settings, Content Templates).
 *
 * Pure and alias-free, so it runs under plain `node --test`.
 */

/** What a template can be attached to. The database holds rows to these ids. */
export const TEMPLATE_TYPES = [
  { id: "learn", label: "Learn guides", composer: "/admin/content/new" },
  { id: "tools", label: "Tool reviews", composer: "/admin/tools/new" },
  // No editor yet; see the Collections entry in lib/admin-modules.ts.
  { id: "collections", label: "Collections", composer: null },
  { id: "comparisons", label: "Comparisons", composer: "/admin/comparisons/new" },
  {
    id: "announcements",
    label: "Announcements",
    composer: "/admin/content/new?type=announcement",
  },
] as const satisfies readonly { id: string; label: string; composer: string | null }[];

export type TemplateType = (typeof TEMPLATE_TYPES)[number]["id"];

export const TEMPLATE_TYPE_IDS = TEMPLATE_TYPES.map(({ id }) => id) as [
  TemplateType,
  ...TemplateType[],
];

/** `?template=` value that opens an editor empty, whatever the default is. */
export const BLANK = "none";

/** The editor link that opens with one template filled in. */
export function composerHref(composer: string, template: string): string {
  return `${composer}${composer.includes("?") ? "&" : "?"}template=${template}`;
}

/** The first attached type that has an editor, for "New from template". */
export function composerFor(types: readonly string[]) {
  for (const type of TEMPLATE_TYPES) {
    if (types.includes(type.id) && type.composer) return type;
  }
  return null;
}

/** The first [[blank]] still in a text, or null. */
export function unfilledBlank(text: string | null): string | null {
  return text?.match(/\[\[[^\]]+\]\]/)?.[0] ?? null;
}

export const BLANK_LEFT = "Fill in or delete the [[blanks]] left over from the template first.";
