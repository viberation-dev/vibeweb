"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { bodyColumns, needsHtml } from "@/lib/content-html";
import { renderSubmissionInfoEmail } from "@/lib/emails/submission-info";
import { sendEmail } from "@/lib/integrations/resend";
import { createClient } from "@/lib/integrations/supabase/server";
import { getSubmission, updateSubmission } from "@/lib/queries/submissions";
import { createTool, deleteTool } from "@/lib/queries/tools";
import { requireStaff } from "@/lib/staff";
import { listingInput, SUBMISSION_KINDS } from "@/lib/submissions";
import { toolEditorSchema } from "@/lib/validation/tool";

export type SubmissionActionState = { error?: string; done?: string };

const target = z.object({ kind: z.enum(SUBMISSION_KINDS), id: z.uuid() });
const noteSchema = z
  .string()
  .trim()
  .max(2000, "Keep the note under 2,000 characters.")
  .transform((value) => value || null);

const GONE = "This submission is gone or already approved. Refresh to see where it stands.";

function revalidateQueue() {
  // The dashboard, Submissions and Moderation all list these.
  revalidatePath("/admin", "layout");
}

/** Lists the submission in the directory, with what staff changed on the way. */
export async function approveSubmissionAction(
  rawTarget: z.input<typeof target>,
  input: { slug: string; category: string; pricing: string; html: string; note: string },
): Promise<SubmissionActionState> {
  await requireStaff("/admin/submissions");

  const { kind, id } = target.parse(rawTarget);
  const note = noteSchema.safeParse(input.note);
  if (!note.success) return { error: note.error.issues[0].message };

  const client = await createClient();
  const submission = await getSubmission(client, kind, id);
  if (!submission || submission.status === "approved") return { error: GONE };
  if (!input.category) return { error: "Pick a category." };

  const { body, body_html } = bodyColumns(input.html);
  // The sender's own line is already the tagline, so it is not repeated as the description.
  const untouched = body === submission.description.trim();
  const parsed = toolEditorSchema.safeParse(
    listingInput(submission, {
      slug: input.slug,
      category: input.category,
      pricing: input.pricing,
      body: untouched ? "" : body,
    }),
  );
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let toolId: string;
  try {
    const tool = await createTool(client, {
      ...parsed.data,
      description_html: !untouched && body_html && needsHtml(body_html) ? body_html : null,
    });
    toolId = tool.id;
  } catch (error) {
    if (/duplicate key|unique/i.test(error instanceof Error ? error.message : "")) {
      return { error: `The slug "${parsed.data.slug}" is already taken.` };
    }
    console.error("approveSubmissionAction:", error);
    return { error: "It could not be listed. Try again in a moment." };
  }

  // Both or neither: a listing whose submission could not be marked approved is taken back.
  let failure: string | null = null;
  try {
    const approved = await updateSubmission(client, kind, id, { status: "approved", note: note.data, tool_id: toolId });
    // Somebody else approved it in the meantime.
    if (!approved) failure = GONE;
  } catch (error) {
    console.error("approveSubmissionAction:", error);
    failure = "It could not be approved, so nothing was listed. Try again in a moment.";
  }
  if (failure) {
    try {
      await deleteTool(client, toolId);
      return { error: failure };
    } catch (error) {
      console.error("approveSubmissionAction:", error);
      failure = `/tools/${parsed.data.slug} was listed, but this submission was not marked approved. Rejecting it clears it from here and leaves the listing up.`;
    }
  }

  // The same pages saveToolAction clears.
  revalidatePath("/tools", "layout");
  revalidatePath("/skills", "layout");
  revalidatePath("/tags", "layout");
  revalidatePath("/new");
  revalidatePath("/");
  revalidatePath("/admin/tools");

  revalidateQueue();
  return failure ? { error: failure } : { done: "Approved and listed." };
}

/** Parks the submission until the sender answers, and emails them the note when there is one. */
export async function requestInfoAction(
  rawTarget: z.input<typeof target>,
  rawNote: string,
): Promise<SubmissionActionState> {
  await requireStaff("/admin/submissions");

  const { kind, id } = target.parse(rawTarget);
  const note = noteSchema.safeParse(rawNote);
  if (!note.success) return { error: note.error.issues[0].message };

  const client = await createClient();
  const submission = await getSubmission(client, kind, id);
  try {
    if (!submission || !(await updateSubmission(client, kind, id, { status: "needs_info", note: note.data }))) {
      return { error: GONE };
    }
  } catch (error) {
    console.error("requestInfoAction:", error);
    return { error: "That did not save. Try again in a moment." };
  }
  revalidateQueue();

  if (!submission.email) return { done: "Marked as needs info. They left no email address, so nothing was sent." };
  if (!note.data) return { done: "Marked as needs info. The note is empty, so nothing was sent." };

  const sent = await sendEmail({
    to: submission.email,
    ...renderSubmissionInfoEmail({ name: submission.name, note: note.data }),
  });
  if (sent.status === "sent") return { done: `Marked as needs info, and your note was emailed to ${submission.email}.` };
  if (sent.status === "failed") console.error(`requestInfoAction: ${sent.detail}`);
  return { error: "Marked as needs info, but the email did not send." };
}

/** Turns a submission down. Nothing is emailed. Used by the studio and the dashboard's review list. */
export async function rejectSubmissionAction(formData: FormData): Promise<SubmissionActionState> {
  await requireStaff("/admin/submissions");

  const { kind, id } = target.parse({ kind: formData.get("kind"), id: formData.get("id") });
  const rawNote = formData.get("note");
  const note = noteSchema.safeParse(rawNote ?? "");
  if (!note.success) return { error: note.error.issues[0].message };

  try {
    const changed = await updateSubmission(await createClient(), kind, id, {
      status: "declined",
      // The dashboard's button sends no note, which must not wipe a saved one.
      ...(rawNote === null ? {} : { note: note.data }),
    });
    if (!changed) return { error: GONE };
  } catch (error) {
    console.error("rejectSubmissionAction:", error);
    return { error: "That did not save. Try again in a moment." };
  }
  revalidateQueue();
  return { done: "Rejected. Nothing was sent to them." };
}
