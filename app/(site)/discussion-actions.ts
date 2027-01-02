"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { isStaff } from "@/lib/app-role";
import { notifyStaffOfComment } from "@/lib/comment-notifications";

import { createClient } from "@/lib/integrations/supabase/server";
import {
  addAppreciation,
  removeAppreciation,
} from "@/lib/queries/appreciations";
import {
  addComment,
  appreciateComment,
  deleteComment,
  setCommentHidden,
  unappreciateComment,
} from "@/lib/queries/comments";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { refreshCommentPages } from "@/lib/refresh-comment-pages";
import { safeRedirect } from "@/lib/validation/auth";
import {
  appreciateCommentSchema,
  appreciateSchema,
  commentIdSchema,
  commentSchema,
  moderateCommentSchema,
} from "@/lib/validation/comments";

/**
 * Appreciations and comments, as plain form actions (VIB-199).
 *
 * Forms posting to Server Actions rather than client components, the way
 * BookmarkButton already works: every control here functions with no
 * JavaScript, and the article pages stay Server Components.
 *
 * Shared by /learn, /blog and /walkthroughs rather than living under one of
 * them, because all three post the same four forms.
 */

type Client = Awaited<ReturnType<typeof createClient>>;

export type CommentFormState = { error?: string };

/**
 * The signed-in user's id, or a redirect to sign in and come back.
 *
 * Read from the session, never from the form. RLS would reject a write aimed
 * at someone else's row, but not accepting a user id from the client removes
 * the question rather than answering it.
 */
async function requireUserId(client: Client, returnTo: string) {
  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    redirect(`/login?redirectTo=${encodeURIComponent(returnTo)}`);
  }
  return data.user.id;
}

/**
 * Where to send the reader back to.
 *
 * Through safeRedirect for the reason the login form uses it: the value ends
 * up in a redirect, and an absolute one would bounce the reader off-site.
 */
function returnPath(formData: FormData, fallback = "/learn"): string {
  return safeRedirect(formData.get("return_to")?.toString(), fallback);
}

/** Appreciate a guide, article or walkthrough, or take it back. */
export async function toggleAppreciationAction(formData: FormData): Promise<void> {
  const parsed = appreciateSchema.safeParse({
    target_type: formData.get("target_type"),
    target_id: formData.get("target_id"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    // Nothing in this form is typed by a human, so a failure means a tampered
    // or stale page and there is no message worth showing.
    throw new Error(`toggleAppreciationAction: ${parsed.error.issues[0].message}`);
  }

  const returnTo = returnPath(formData);
  const supabase = await createClient();
  const userId = await requireUserId(supabase, returnTo);
  const target = {
    targetType: parsed.data.target_type,
    targetId: parsed.data.target_id,
  };

  if (parsed.data.intent === "add") {
    await addAppreciation(supabase, userId, target);
  } else {
    await removeAppreciation(supabase, userId, target);
  }

  revalidatePath(returnTo.split("?")[0]);
}

/**
 * Post a comment or a reply.
 *
 * The only form here a person types into, so it is the only one whose
 * validation failure is worth reporting rather than throwing: an empty or
 * over-long comment is a mistake, not tampering.
 */
export async function addCommentAction(
  _previous: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const parsed = commentSchema.safeParse({
    target_type: formData.get("target_type"),
    target_id: formData.get("target_id"),
    body: formData.get("body"),
    parent_id: formData.get("parent_id"),
  });

  const returnTo = returnPath(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  /*
   * Not requireUserId: its redirect to sign-in would throw the draft away.
   */
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return {
      error:
        "Your session has expired. Copy your comment, then sign in again to post it.",
    };
  }
  const userId = auth.user.id;
  const target = {
    targetType: parsed.data.target_type,
    targetId: parsed.data.target_id,
  };

  await addComment(supabase, userId, target, parsed.data.body, parsed.data.parent_id);

  /*
   * Tell staff, after the response has gone out (VIB-205).
   *
   * In after() so the commenter is not waiting on Resend, and so a mail
   * failure cannot fail a comment that is already saved — the arrangement
   * the view counters use. Anything that goes wrong is logged, not thrown.
   */
  after(async () => {
    /*
     * Read in here, not before the response: the name and the role are only
     * needed by the mail, and a profile lookup on the commenter's critical
     * path would be latency spent on something they never see.
     */
    const profile = await getCurrentProfile(supabase);
    const outcome = await notifyStaffOfComment(supabase, {
      target,
      body: parsed.data.body,
      isReply: parsed.data.parent_id !== null,
      /*
       * The public display name, never the email: this mail quotes a
       * member to a moderator, and their address is not part of that.
       */
      commenterName: profile?.username?.trim() || "A member",
      commenterIsStaff: profile ? isStaff(profile.app_role) : false,
      returnTo,
    });

    if (outcome.status === "failed") {
      console.error("comment notification failed", outcome.detail);
    }
  });

  revalidatePath(returnTo.split("?")[0]);
  return {};
}

/** Delete one's own comment. The owner-only policy is what enforces "own". */
export async function deleteCommentAction(formData: FormData): Promise<void> {
  const parsed = commentIdSchema.safeParse({
    comment_id: formData.get("comment_id"),
  });

  if (!parsed.success) {
    throw new Error(`deleteCommentAction: ${parsed.error.issues[0].message}`);
  }

  const returnTo = returnPath(formData);
  const supabase = await createClient();
  const userId = await requireUserId(supabase, returnTo);

  await deleteComment(supabase, userId, parsed.data.comment_id);
  revalidatePath(returnTo.split("?")[0]);
}

/** Appreciate someone else's comment, or take it back. */
export async function toggleCommentAppreciationAction(
  formData: FormData,
): Promise<void> {
  const parsed = appreciateCommentSchema.safeParse({
    comment_id: formData.get("comment_id"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    throw new Error(
      `toggleCommentAppreciationAction: ${parsed.error.issues[0].message}`,
    );
  }

  const returnTo = returnPath(formData);
  const supabase = await createClient();
  const userId = await requireUserId(supabase, returnTo);

  if (parsed.data.intent === "add") {
    await appreciateComment(supabase, userId, parsed.data.comment_id);
  } else {
    await unappreciateComment(supabase, userId, parsed.data.comment_id);
  }

  revalidatePath(returnTo.split("?")[0]);
}

/**
 * Hide or restore a comment.
 *
 * No staff check here beyond having a session: `comments_moderate` is the
 * boundary, and a second check in app code that could drift from the policy
 * is worse than one that cannot. A member who posts this form writes nothing.
 */
export async function moderateCommentAction(formData: FormData): Promise<void> {
  const parsed = moderateCommentSchema.safeParse({
    comment_id: formData.get("comment_id"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    throw new Error(`moderateCommentAction: ${parsed.error.issues[0].message}`);
  }

  const returnTo = returnPath(formData);
  const supabase = await createClient();
  const staffId = await requireUserId(supabase, returnTo);

  const changed = await setCommentHidden(
    supabase,
    parsed.data.comment_id,
    parsed.data.intent === "hide",
    staffId,
  );
  // The dashboard posts this form too, and returns to /admin. Only on a real
  // change, so a member posting it cannot rebuild every article.
  if (changed) refreshCommentPages();
  revalidatePath(returnTo.split("?")[0]);
}
