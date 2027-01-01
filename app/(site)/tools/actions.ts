"use server";

import { after } from "next/server";

import { sendFeedback } from "@/lib/feedback";
import { isBotSubmission, usernameOrNull } from "@/lib/feedback-guard";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { createToolSubmission } from "@/lib/queries/submissions";
import { siteUrl } from "@/lib/site-url";
import { TOOL_CATEGORIES } from "@/lib/tool-categories";
import {
  suggestionMessage,
  toolSuggestionSchema,
} from "@/lib/validation/tool-suggestion";

export type SubmitToolState = { error?: string; sent?: string };

/**
 * "Submit a tool". Stored, so it can wait for review on /admin/submissions.
 * The email is only a heads-up: once the row is saved the submission has gone
 * through, whatever happens to the email. See submitSkillAction.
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

  const tool = parsed.data;

  const supabase = await createClient();
  try {
    await createToolSubmission(supabase, {
      name: tool.name,
      url: tool.url,
      // The form offers the labels. Anything else reads as "not sure".
      category: TOOL_CATEGORIES.find(({ label }) => label === tool.category)?.value ?? null,
      pricing: tool.pricing,
      description: tool.description,
      email: tool.email,
    });
  } catch (error) {
    console.error("submitToolAction:", error);
    return {
      error: "Your tool did not send. Try again in a moment, or email hello@viberation.dev.",
    };
  }

  const username = await usernameOrNull(() => getCurrentProfile(supabase));
  after(async () => {
    const result = await sendFeedback(
      { kind: "tool_submission", message: suggestionMessage(tool), email: tool.email, username },
      siteUrl,
    );
    if (result.status === "failed") console.error(`submitToolAction: ${result.detail}`);
  });

  return { sent: tool.name };
}
