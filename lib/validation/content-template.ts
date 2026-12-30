import { z } from "zod";

// Relative, with the extension: imported by a plain `node --test` file.
import { TEMPLATE_TYPE_IDS } from "../content-templates.ts";

/** Limits match the checks in the content_templates migration. */
export const TEMPLATE_LIMITS = { name: 80, description: 200, body: 20000 } as const;

const types = z
  .array(z.enum(TEMPLATE_TYPE_IDS))
  .transform((values) => [...new Set(values)]);

export const contentTemplateSchema = z.object({
  /** Present for an edit, and for putting back a deleted template. */
  id: z.uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Give the template a name.")
    .max(TEMPLATE_LIMITS.name, `Names can be ${TEMPLATE_LIMITS.name} characters at most.`),
  description: z
    .string()
    .trim()
    .max(
      TEMPLATE_LIMITS.description,
      `Descriptions can be ${TEMPLATE_LIMITS.description} characters at most.`,
    ),
  body: z
    .string()
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(1, "Write the starter text.")
        .max(TEMPLATE_LIMITS.body, `Starter text can be ${TEMPLATE_LIMITS.body} characters at most.`),
    ),
  types,
});

export type ContentTemplateInput = z.infer<typeof contentTemplateSchema>;

/** The default for each type; null starts a new item blank. */
export const templateDefaultsSchema = z.partialRecord(
  z.enum(TEMPLATE_TYPE_IDS),
  z.uuid().nullable(),
);

export type TemplateDefaults = z.infer<typeof templateDefaultsSchema>;
