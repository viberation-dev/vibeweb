import { z } from "zod";

import { emailSchema } from "./auth.ts";
import { feedbackSchema } from "./feedback.ts";
import { toolSuggestionSchema } from "./tool-suggestion.ts";

/**
 * Server-side validation for the contact form. Sent through the feedback
 * email path, so nothing is stored.
 *
 * Relative imports with the extension so `node --test` can load it.
 */

/** The form's topics, in order. Each is a feedback kind, so it has a subject line. */
export const CONTACT_TOPICS = [
  { value: "tool", label: "Tool suggestion" },
  { value: "correction", label: "Report a mistake" },
  { value: "partnership", label: "Partnership" },
  { value: "question", label: "Something else" },
] as const;

export const contactSchema = z.object({
  topic: z.enum(
    CONTACT_TOPICS.map((topic) => topic.value),
    { message: "Pick what this is about." },
  ),

  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(100, "Keep your name under 100 characters.")
    // One line, so it cannot fake the lines around it in the email.
    .transform((name) => name.replace(/\s+/g, " ")),

  // Required, unlike feedback: there is no answering a question without it.
  email: emailSchema.transform((email) => email.toLowerCase()),

  url: z
    .string()
    .trim()
    .refine(
      (url) => url === "" || toolSuggestionSchema.shape.url.safeParse(url).success,
      "Enter a link starting with https://, or leave it blank.",
    ),

  message: feedbackSchema.shape.message,
});

export type ContactInput = z.infer<typeof contactSchema>;

/**
 * The submission as the plain-text message the feedback email carries.
 *
 * The name goes in the body, not the "From" line: that line is a verified
 * username, and this is whatever someone typed.
 */
export function contactMessage(input: ContactInput): string {
  return [
    input.message,
    "",
    `Name given: ${input.name}`,
    ...(input.url ? [`Page: ${input.url}`] : []),
  ].join("\n");
}
