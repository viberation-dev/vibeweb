"use server";

import { sendFeedback } from "@/lib/feedback";
import { isBotSubmission, usernameOrNull } from "@/lib/feedback-guard";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { siteUrl } from "@/lib/site-url";
import { contactMessage, contactSchema } from "@/lib/validation/contact";

export type ContactFormState = { error?: string; notice?: string };

/** A dropped bot gets the same sentence as a person. See lib/feedback-guard. */
const SENT = "Thanks, your message is on its way to us. Replies come by email.";

/**
 * The contact form. Emailed through the feedback path, defended the same way
 * (honeypot, zod, nothing stored), and awaited so "thanks" is only said once
 * the email has left. See submitFeedbackAction.
 */
export async function submitContactAction(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  if (isBotSubmission(formData.get("company"))) return { notice: SENT };

  const parsed = contactSchema.safeParse({
    topic: formData.get("topic"),
    name: formData.get("name"),
    email: formData.get("email"),
    url: formData.get("url"),
    message: formData.get("message"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const username = await usernameOrNull(() => getCurrentProfile(supabase));

  const result = await sendFeedback(
    {
      kind: parsed.data.topic,
      message: contactMessage(parsed.data),
      email: parsed.data.email,
      username,
    },
    siteUrl,
  );

  switch (result.status) {
    case "sent":
      return { notice: SENT };
    case "not_configured":
      return {
        error:
          "This form is not switched on here yet. Email hello@viberation.dev instead.",
      };
    case "failed":
      console.error(`submitContactAction: ${result.detail}`);
      return {
        error:
          "Your message did not send. Try again in a moment, or email hello@viberation.dev.",
      };
  }
}
