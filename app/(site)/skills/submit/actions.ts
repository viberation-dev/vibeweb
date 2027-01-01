"use server";

import { after } from "next/server";

import { isStaff } from "@/lib/app-role";
import { sendFeedback } from "@/lib/feedback";
import { isBotSubmission } from "@/lib/feedback-guard";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { createSkillSubmission } from "@/lib/queries/skill-submissions";
import { siteUrl } from "@/lib/site-url";
import { skillSubmissionSchema } from "@/lib/validation/skill-submission";

export type SubmitSkillState = {
  error?: string;
  sent?: { name: string; staff: boolean };
};

/**
 * "Submit a skill". Stored, unlike Submit a tool, so it can wait in the
 * review list on /admin. The email is only a heads-up: once the row is saved
 * the submission has gone through, whatever happens to the email.
 */
export async function submitSkillAction(
  _previous: SubmitSkillState,
  formData: FormData,
): Promise<SubmitSkillState> {
  // Before validation, so a bot is never told which field to fix.
  if (isBotSubmission(formData.get("company"))) {
    return { sent: { name: String(formData.get("name") ?? ""), staff: false } };
  }

  const parsed = skillSubmissionSchema.safeParse({
    name: formData.get("name"),
    url: formData.get("url"),
    category: formData.get("category"),
    license: formData.get("license"),
    agents: formData.getAll("agents"),
    description: formData.get("description"),
    manifest: formData.get("manifest"),
    email: formData.get("email"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const skill = parsed.data;

  const supabase = await createClient();
  try {
    await createSkillSubmission(supabase, skill);
  } catch (error) {
    console.error("submitSkillAction:", error);
    return {
      error:
        "Your skill did not send. Try again in a moment, or email hello@viberation.dev.",
    };
  }

  // Only decides whose name is in the email and whether to show the staff link.
  const profile = await getCurrentProfile(supabase).catch((error) => {
    console.error("submitSkillAction: profile lookup failed", error);
    return null;
  });

  after(async () => {
    const result = await sendFeedback(
      {
        kind: "skill",
        message: [`Skill: ${skill.name}`, `Link: ${skill.url}`, "", skill.description].join("\n"),
        email: skill.email,
        username: profile?.username ?? null,
      },
      siteUrl,
    );
    if (result.status === "failed") console.error(`submitSkillAction: ${result.detail}`);
  });

  return {
    sent: { name: skill.name, staff: profile ? isStaff(profile.app_role) : false },
  };
}
