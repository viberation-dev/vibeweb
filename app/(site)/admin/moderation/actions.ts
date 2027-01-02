"use server";

import { revalidatePath } from "next/cache";

import { BLANK_LEFT, unfilledBlank } from "@/lib/content-templates";
import { createClient } from "@/lib/integrations/supabase/server";
import { setCommentHidden } from "@/lib/queries/comments";
import { moderateTestimonial } from "@/lib/queries/moderation";
import { updateSubmission } from "@/lib/queries/submissions";
import { getTestimonialById } from "@/lib/queries/testimonials";
import { requireStaff } from "@/lib/staff";
import { quoteCorrection } from "@/lib/testimonials";
import { moderationDecisionSchema, type ModerationDecision } from "@/lib/validation/moderation";

/**
 * Applies one decision from the Moderation screen. RLS is the boundary: all
 * three tables are staff-write.
 */
export async function moderateAction(input: ModerationDecision): Promise<{ error?: string }> {
  const profile = await requireStaff("/admin/moderation");

  const parsed = moderationDecisionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const item = parsed.data;

  const supabase = await createClient();
  try {
    if (item.kind === "comment") {
      await setCommentHidden(supabase, item.id, item.decision === "hide", profile.id);
      // Cached for an hour otherwise, with the hidden comment still in them.
      for (const section of ["blog", "learn", "walkthroughs"]) {
        revalidatePath(`/(site)/${section}/[slug]`, "page");
      }
    } else if (item.kind === "submission") {
      const changed = await updateSubmission(supabase, item.submissionKind, item.id, {
        status: item.decision === "hide" ? "declined" : "pending",
      });
      if (!changed) return { error: "This submission is gone or already approved. Refresh to see where it stands." };
    } else {
      const current = await getTestimonialById(supabase, item.id);
      if (!current) return { error: "This testimonial is gone. Refresh to see what is left." };
      const live = item.decision === "approve" || (item.decision === "save" && current.published);
      if (live && unfilledBlank(item.quote ?? current.quote)) return { error: BLANK_LEFT };
      await moderateTestimonial(supabase, item.id, {
        ...quoteCorrection(current.quote, item.quote),
        published: item.decision === "save" ? undefined : item.decision === "approve",
      });
      // Where the published quotes show.
      revalidatePath("/");
      // With the route group, or it matches nothing and the cached page stays.
      revalidatePath("/(site)/tools", "layout");
    }
  } catch (error) {
    console.error("moderateAction:", error);
    return { error: "That did not save. Refresh and try again." };
  }

  // The dashboard's review list and the moderation pages read the same rows.
  revalidatePath("/admin", "layout");
  return {};
}
