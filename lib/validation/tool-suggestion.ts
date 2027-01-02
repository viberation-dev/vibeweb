import { z } from "zod";

import { feedbackSchema } from "./feedback.ts";

/**
 * Server-side validation for "Submit a tool" on the directory (2026-12
 * listing redesign). The same limits are CHECKs on `tool_submissions`, because
 * the table takes inserts from anyone. The reply address gets the feedback
 * form's checks.
 *
 * Relative imports with the extension so `node --test` can load it.
 */

export const SUGGESTION_PRICING = ["Free or open source", "Freemium", "Paid", "Not sure"] as const;

/** What gets listed. Shown in the submit dialog and the /contact FAQ. */
export const LISTING_CRITERIA =
  "We list tools that help people build, ship or maintain apps with AI. You should be able to try them without a sales call.";

export const toolSuggestionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the tool's name.")
    .max(100, "Keep the name under 100 characters."),

  // http(s) only: this lands as a link in an inbox.
  url: z
    .string()
    .trim()
    .max(500, "That link is too long.")
    .pipe(z.url({ protocol: /^https?$/, message: "Enter a link starting with https://" })),

  category: z.string().trim().max(60).optional().default(""),

  pricing: z.enum(SUGGESTION_PRICING, { message: "Pick a pricing model." }),

  description: z
    .string()
    .trim()
    .min(10, "Tell us what it does in a sentence.")
    .max(300, "Keep it under 300 characters."),

  email: feedbackSchema.shape.email,
});

export type ToolSuggestion = z.infer<typeof toolSuggestionSchema>;

/** The suggestion as the plain-text message the feedback email carries. */
export function suggestionMessage(s: ToolSuggestion): string {
  return [
    `Tool: ${s.name}`,
    `Link: ${s.url}`,
    s.category ? `Category: ${s.category}` : null,
    `Pricing: ${s.pricing}`,
    "",
    s.description,
  ]
    .filter((line) => line !== null)
    .join("\n");
}
