import { z } from "zod";

import { SUBMISSION_KINDS } from "@/lib/submissions";

/** One decision from the Moderation screen. Each kind allows only its own. */
export const moderationDecisionSchema = z.discriminatedUnion("kind", [
  // Approving one means filling in its listing, which the Review Studio does.
  z.object({
    kind: z.literal("submission"),
    submissionKind: z.enum(SUBMISSION_KINDS),
    id: z.uuid(),
    decision: z.enum(["hide", "reopen"]),
  }),
  z.object({ kind: z.literal("comment"), id: z.uuid(), decision: z.enum(["approve", "hide"]) }),
  z.object({
    kind: z.literal("testimonial"),
    id: z.uuid(),
    decision: z.enum(["approve", "hide", "save"]),
    quote: z.string().trim().min(1, "A testimonial needs the quote itself.").optional(),
  }),
]);

export type ModerationDecision = z.input<typeof moderationDecisionSchema>;
