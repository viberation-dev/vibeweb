import { z } from "zod";

// Relative, with the extension: imported by a plain `node --test` file,
// which resolves no "@/" alias.
import {
  DESIGN_CHOICE_NAMES,
  DESIGN_MEDIA_NAMES,
  DESIGN_TEXTS,
  DESIGN_TOKEN_NAMES,
  HEX_COLOUR,
  designContrastProblem,
  parseDesignTokens,
} from "../design-tokens.ts";
import {
  ROBOTS_OPTIONS,
  SEO_LIMITS,
  defaultSeo,
  type RobotsDirective,
  type SeoSettings,
} from "../seo-settings.ts";
import { BADGE_MODES } from "../tool-badges.ts";

const designModeSchema = z
  .partialRecord(
    z.enum(DESIGN_TOKEN_NAMES),
    z
      .string()
      .regex(HEX_COLOUR, "Colours have to be hex, like #fffff2, or #fffff280 with opacity."),
  )
  .default({});

const designText = ({ label, max }: { label: string; max: number }) =>
  z
    .string()
    .trim()
    .min(1, `${label} cannot be empty.`)
    .max(max, `${label} can be ${max} characters at most.`)
    .optional();

/**
 * The design tokens half of the form (VIB-246).
 *
 * Refuses a colour that would leave text unreadable rather than saving it:
 * the page this is posted from is painted in these colours too, so a bad
 * save could hide the form needed to undo it.
 */
const designShape = z
  .object({
    light: designModeSchema,
    dark: designModeSchema,
    // Ids only: parseDesignTokens drops any that is not a listed option.
    choices: z.partialRecord(z.enum(DESIGN_CHOICE_NAMES), z.string()).default({}),
    text: z
      .object({
        "brand-name": designText(DESIGN_TEXTS["brand-name"]),
        tagline: designText(DESIGN_TEXTS.tagline),
      })
      .default({}),
    // Shape only, by parseDesignTokens. That the file exists is checked on save.
    media: z.partialRecord(z.enum(DESIGN_MEDIA_NAMES), z.string()).default({}),
  })
  .transform(parseDesignTokens);

export const designTokensSchema = designShape.superRefine((tokens, ctx) => {
    const problem = designContrastProblem(tokens);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

/**
 * Server-side validation for the card badges form (VIB-187).
 *
 * The bounds match the CHECK constraints in the migration rather than being
 * looser: a value the database would refuse should come back as a form error
 * naming the field, not a 500 naming a constraint.
 */
export const badgeSettingsSchema = z.object({
  tool_badge_mode: z.enum(BADGE_MODES),
  badge_new_days: z.coerce
    .number()
    .int("Days have to be a whole number.")
    .min(1, "A window shorter than a day badges nothing.")
    .max(365, "A window longer than a year is not news."),
  badge_popular_views: z.coerce
    .number()
    .int("Views have to be a whole number.")
    .min(1, "The threshold has to be at least one view."),
});

/** Server-side validation for the Design & Style form. */
export const designSettingsSchema = z.object({
  design_tokens: designTokensSchema,
  // Not contrast-checked: a default paints nothing until it is reset to and
  // saved, and that save goes through the check above.
  design_token_defaults: designShape,
});

/** Server-side validation for the SEO & Indexing form. */
export const seoSettingsSchema = z.object({
  titleTemplate: z
    .string()
    .trim()
    .max(
      SEO_LIMITS.titleTemplate,
      `The title template can be ${SEO_LIMITS.titleTemplate} characters at most.`,
    )
    .refine(
      (value) => value.split("%s").length === 2,
      "The title template needs %s once, where the page name goes.",
    ),
  description: z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, "The default description cannot be empty.")
        .max(
          SEO_LIMITS.description,
          `The default description can be ${SEO_LIMITS.description} characters at most.`,
        ),
    ),
  robots: z.enum(ROBOTS_OPTIONS.map((option) => option.id) as [RobotsDirective, ...RobotsDirective[]]),
  xHandle: z
    .string()
    .trim()
    .regex(/^@?\w{1,15}$|^$/, "An X handle is up to 15 letters, numbers or underscores.")
    .transform((value) => (value && !value.startsWith("@") ? `@${value}` : value)),
  sitemap: z.boolean(),
  llms: z.boolean(),
  jsonLd: z.boolean(),
}) satisfies z.ZodType<SeoSettings, unknown>;

/**
 * The settings in force from whatever the column holds. Each field stands
 * alone, so one bad value falls back to its default and the rest survive.
 */
export function readSeoSettings(value: unknown, brandName: string): SeoSettings {
  const stored = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const valid = Object.entries(seoSettingsSchema.shape).flatMap(([key, field]) => {
    const parsed = field.safeParse(stored[key]);
    return parsed.success ? [[key, parsed.data]] : [];
  });
  return { ...defaultSeo(brandName), ...Object.fromEntries(valid) };
}
