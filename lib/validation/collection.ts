import { z } from "zod";

/* Relative, with the extension, so a plain `node --test` can load it. */
import { COLLECTION_CATEGORIES } from "../collections.ts";
import { BLANK_LEFT, unfilledBlank } from "../content-templates.ts";
import { PAGE_FIELDS } from "./content.ts";

const CATEGORY_VALUES = COLLECTION_CATEGORIES.map(({ value }) => value);

/** Longer than this and the cards on /collections stop lining up. */
export const SUMMARY_MAX = 300;

/** Server-side validation for the collection editor. The security control is RLS. */
export const collectionEditorSchema = z
  .object({
    title: z.string().trim().min(1, "Give the collection a title."),
    ...PAGE_FIELDS,
    category: z
      .union([z.enum(CATEGORY_VALUES), z.literal("")])
      .transform((value) => (value === "" ? null : value)),
    /** The guide's opening paragraph, from collectionColumns(). */
    description: z
      .string()
      .max(
        SUMMARY_MAX,
        `Keep the first paragraph under ${SUMMARY_MAX} characters. It is the summary on the collection's card.`,
      )
      .transform((value) => value || null),
    status: z.enum(["draft", "published"]),
    /** Every word of the guide, only to check it. */
    text: z.string(),
    is_spotlight: z.literal("on").nullish().transform((value) => value === "on"),
    tool_ids: z
      .array(z.uuid("Pick the tools from the list."))
      .max(50, "A collection can hold up to 50 tools.")
      .transform((ids) => [...new Set(ids)]),
  })
  // A draft may keep them: an unfinished piece is what a draft is.
  .refine((value) => value.status === "draft" || !unfilledBlank(value.text), {
    message: BLANK_LEFT,
    path: ["text"],
  })
  .refine((value) => value.status === "published" || !value.is_spotlight, {
    message: "A draft can't be the featured spotlight. Publish it, or turn the spotlight off.",
    path: ["is_spotlight"],
  })
  .transform(({ text, ...rest }) => {
    void text;
    return rest;
  });

export type CollectionEditorInput = z.infer<typeof collectionEditorSchema>;
