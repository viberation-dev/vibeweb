import { z } from "zod";

import { SKILL_AGENT_IDS, SKILL_CATEGORY_VALUES } from "../skill-taxonomy.ts";
import { feedbackSchema } from "./feedback.ts";
import { toolSuggestionSchema } from "./tool-suggestion.ts";

/**
 * Server-side validation for /skills/submit. The same limits are CHECKs on
 * `skill_submissions`, because the table takes inserts from anyone.
 *
 * Relative imports with the extension so `node --test` can load it.
 */

export const SKILL_LICENSES = ["MIT", "Apache-2.0", "BSD-3-Clause", "Other open source"] as const;

export const skillSubmissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the skill's name.")
    .max(100, "Keep the name under 100 characters."),
  url: toolSuggestionSchema.shape.url,
  category: z.enum(SKILL_CATEGORY_VALUES, { message: "Pick a category." }),
  license: z.enum(SKILL_LICENSES, { message: "Pick a license." }),
  agents: z.array(z.enum(SKILL_AGENT_IDS)).min(1, "Pick at least one agent it works in."),
  description: z
    .string()
    .trim()
    .min(10, "Tell us what it does in a sentence.")
    .max(300, "Keep the description under 300 characters."),
  manifest: z
    .string()
    .trim()
    .max(8000, "Paste only the top of the SKILL.md, under 8,000 characters.")
    .transform((value) => value || null),
  email: feedbackSchema.shape.email,
});

export type SkillSubmissionInput = z.infer<typeof skillSubmissionSchema>;
