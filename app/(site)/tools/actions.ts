"use server";

import { sendFeedback } from "@/lib/feedback";
import { isBotSubmission, usernameOrNull } from "@/lib/feedback-guard";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { siteUrl } from "@/lib/site-url";
import {
  suggestionMessage,
  toolSuggestionSchema,
} from "@/lib/validation/tool-suggestion";

export type SubmitToolState = { error?: string; sent?: string };

/**
 * "Submit a tool" on the directory. Emailed through the feedback path,
 * defended the same way (honeypot, zod, nothing stored), and awaited so
 * "thanks" is only said once the email has left. See submitFeedbackAction.
 */
export async function submitToolAction(
  _previous: SubmitToolState,
  formData: FormData,
): Promise<SubmitToolState> {
  const name = String(formData.get("name") ?? "").trim() || "Your tool";
  if (isBotSubmission(formData.get("company"))) return { sent: name };

  const parsed = toolSuggestionSchema.safeParse({
    name: formData.get("name"),
    url: formData.get("url"),
    category: formData.get("category") ?? undefined,
    pricing: formData.get("pricing"),
    description: formData.get("description"),
    email: formData.get("email"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const username = await usernameOrNull(() => getCurrentProfile(supabase));

  const result = await sendFeedback(
    {
      kind: "tool",
      message: suggestionMessage(parsed.data),
      email: parsed.data.email,
      username,
    },
    siteUrl,
  );

  switch (result.status) {
    case "sent":
      return { sent: parsed.data.name };
    case "not_configured":
      return {
        error:
          "Suggestions are not switched on here yet. Email hello@viberation.dev instead.",
      };
    case "failed":
      console.error(`submitToolAction: ${result.detail}`);
      return { error: "Something went wrong. Try again in a moment." };
  }
}
