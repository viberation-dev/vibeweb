import { z } from "zod";

import { feedbackSchema, type FeedbackKind } from "./feedback.ts";
import { toolSuggestionSchema } from "./tool-suggestion.ts";

/**
 * Server-side validation for the contact form, which also took over the
 * feedback page. Sent through the feedback email path, so nothing is stored.
 *
 * Relative imports with the extension so `node --test` can load it.
 */

/**
 * The form's topics, in order. `reply` marks the ones that are pointless
 * without an answer, so they need an email address. The rest can be anonymous,
 * as they were on the feedback page.
 */
export const CONTACT_TOPICS: readonly {
  value: FeedbackKind;
  label: string;
  reply?: true;
}[] = [
  { value: "tool", label: "Tool suggestion" },
  { value: "correction", label: "Report a mistake" },
  { value: "broken", label: "Something's broken" },
  { value: "feature", label: "Feature idea" },
  { value: "improvement", label: "Improvement" },
  { value: "partnership", label: "Partnership", reply: true },
  { value: "question", label: "Question", reply: true },
  { value: "other", label: "Something else" },
];

/** The id of a topic's radio, so `/contact#topic-correction` opens on it. */
export function topicId(kind: FeedbackKind): string {
  return `topic-${kind}`;
}

export function needsReply(kind: string): boolean {
  return CONTACT_TOPICS.some((topic) => topic.value === kind && topic.reply);
}

export const contactSchema = feedbackSchema
  .extend({
    name: z
      .string()
      .trim()
      .max(100, "Keep your name under 100 characters.")
      // One line, so it cannot fake the lines around it in the email.
      .transform((name) => name.replace(/\s+/g, " ")),

    url: z
      .string()
      .trim()
      .refine(
        (url) => url === "" || toolSuggestionSchema.shape.url.safeParse(url).success,
        "Enter a link starting with https://, or leave it blank.",
      ),
  })
  .refine((input) => input.email !== null || !needsReply(input.kind), {
    message: "Add your email address so we can reply.",
    path: ["email"],
  });

export type ContactInput = z.infer<typeof contactSchema>;

/**
 * The submission as the plain-text message the feedback email carries.
 *
 * The name goes in the body, not the "From" line: that line is a verified
 * username, and this is whatever someone typed.
 */
export function contactMessage(input: ContactInput): string {
  const details = [
    ...(input.name ? [`Name given: ${input.name}`] : []),
    ...(input.url ? [`Page: ${input.url}`] : []),
  ];
  return [input.message, ...(details.length ? ["", ...details] : [])].join("\n");
}
