import { unstable_rethrow } from "next/navigation";

import { moderateAction } from "@/app/(site)/admin/moderation/actions";
import type { ModerationDecision } from "@/lib/validation/moderation";

/** moderateAction, with a dropped connection or a server crash as an error to show. */
export async function moderate(input: ModerationDecision): Promise<{ error?: string }> {
  try {
    return await moderateAction(input);
  } catch (error) {
    // An expired session redirects to sign-in, and Next does that by throwing.
    unstable_rethrow(error);
    return { error: "That did not save. Check your connection and try again." };
  }
}
