"use server";

import { sendFeedback } from "@/lib/feedback";
import {
  SUBMITTED_NOTICE,
  isBotSubmission,
  usernameOrNull,
} from "@/lib/feedback-guard";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { siteUrl } from "@/lib/site-url";
import { contactMessage, contactSchema } from "@/lib/validation/contact";

export type ContactFormState = { error?: string; notice?: string };

/**
 * The contact form, which is also where feedback goes (VIB-237).
 *
 * Public and unauthenticated, so it is defended like the newsletter signup: a
 * honeypot a person never sees, and nothing written to our own database.
 *
 * The send is awaited rather than left to `after()`: here the email *is* the
 * submission, so "that's gone through" is only said once it has left.
 */
export async function submitContactAction(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // Before validation, so a bot is never told which field to fix.
  if (isBotSubmission(formData.get("company"))) {
    return { notice: SUBMITTED_NOTICE };
  }

  const parsed = contactSchema.safeParse({
    kind: formData.get("kind"),
    name: formData.get("name"),
    email: formData.get("email"),
    url: formData.get("url"),
    message: formData.get("message"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // From the session, never the form: a username is a claim about who someone is.
  const supabase = await createClient();
  const username = await usernameOrNull(() => getCurrentProfile(supabase));

  const result = await sendFeedback(
    {
      kind: parsed.data.kind,
      message: contactMessage(parsed.data),
      email: parsed.data.email,
      username,
    },
    siteUrl,
  );

  switch (result.status) {
    case "sent":
      return { notice: SUBMITTED_NOTICE };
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
