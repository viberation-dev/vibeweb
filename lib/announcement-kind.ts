/*
 * Alias-free so it runs under plain `node --test`, like the schema that uses it.
 */

/** What sort of post an announcement is. The database holds rows to these values. */
export const ANNOUNCEMENT_KINDS = [
  { value: "release_note", label: "Release note" },
  { value: "blog_post", label: "Blog post" },
  { value: "changelog", label: "Changelog" },
  { value: "community", label: "Community" },
] as const;

export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number]["value"];

export const ANNOUNCEMENT_KIND_VALUES = ANNOUNCEMENT_KINDS.map(({ value }) => value) as [
  AnnouncementKind,
  ...AnnouncementKind[],
];

/** Posts written before kinds existed have none: they are blog posts. */
export function announcementKind(value: string | null | undefined) {
  return ANNOUNCEMENT_KINDS.find((kind) => kind.value === value) ?? ANNOUNCEMENT_KINDS[1];
}
