"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  resendSignupConfirmation,
  resetPasswordForEmail,
  signInWithOAuth,
  signInWithPassword,
  signOut as adapterSignOut,
  signOutOtherSessions,
  signUpWithPassword,
  updatePassword,
} from "@/lib/integrations/supabase/auth";
import { landingPath } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";
import {
  forgotPasswordSchema,
  oauthProviderSchema,
  resetPasswordSchema,
  safeRedirect,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

export type AuthFormState = {
  error?: string;
  notice?: string;
  /** Set once a signup or reset email is sent; swaps in the check-your-email screen. */
  sentTo?: string;
};

/** Absolute origin of this deployment, for email confirmation links. */
async function currentOrigin(): Promise<string> {
  const headerList = await headers();
  const origin = headerList.get("origin");
  if (origin) return origin;

  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function signInAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const result = await signInWithPassword(
    supabase,
    parsed.data.email,
    parsed.data.password,
  );

  if (!result.ok) {
    return { error: result.message };
  }

  revalidatePath("/", "layout");
  const profile = await getCurrentProfile(supabase).catch(() => null);
  redirect(landingPath(profile?.app_role, safeRedirect(formData.get("redirectTo")?.toString())));
}

export async function signUpAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const result = await signUpWithPassword(
    supabase,
    parsed.data.email,
    parsed.data.password,
    await confirmSignupUrl(),
  );

  if (!result.ok) {
    return { error: result.message };
  }

  /*
   * Deliberately the same message whether or not the address was already
   * registered. Saying "that email is taken" would turn this form into an
   * account-existence oracle.
   */
  return { sentTo: parsed.data.email };
}

/** Where every signup confirmation link lands. */
async function confirmSignupUrl(): Promise<string> {
  // §31: onboarding "runs once, post-signup", so the confirmation link lands
  // there rather than on the home feed. /onboarding sends anyone who has
  // already finished straight back to "/", so this cannot re-run the flow.
  return `${await currentOrigin()}/auth/confirm?next=${encodeURIComponent("/onboarding")}`;
}

/**
 * Sends the signup confirmation again, from the check-your-email screen.
 *
 * Same answer whatever happens to the address, for the same oracle reason as
 * signup itself. Supabase's own rate limit applies; its message is passed on
 * because "wait a minute" is useful and says nothing about the account.
 */
export async function resendConfirmationAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const result = await resendSignupConfirmation(
    supabase,
    parsed.data.email,
    await confirmSignupUrl(),
  );

  if (!result.ok) {
    return { error: result.message };
  }

  return { notice: "Sent again. It can take a minute to arrive." };
}

export async function forgotPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const origin = await currentOrigin();

  /*
   * The recovery link lands on /auth/confirm, which exchanges the token for a
   * session and forwards to /reset-password.
   *
   * Both hops are named here rather than in the email template, which matters
   * for two reasons: `origin` is this deployment, so a preview's recovery mail
   * points back at the preview instead of production, and the destination
   * lives with the code that owns it. The template just appends the token to
   * `{{ .RedirectTo }}` — which is why the query string below is load-bearing
   * and not decoration (VIB-66).
   */
  const result = await resetPasswordForEmail(
    supabase,
    parsed.data.email,
    `${origin}/auth/confirm?next=${encodeURIComponent("/reset-password")}`,
  );

  if (!result.ok) {
    return { error: result.message };
  }

  /*
   * Same answer whether or not that address has an account, matching signup.
   * A form that says "no account with that email" is an account-existence
   * oracle, and this one would be readable by anyone.
   */
  return { sentTo: parsed.data.email };
}

export async function resetPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const result = await updatePassword(supabase, parsed.data.password);

  if (!result.ok) {
    return { error: result.message };
  }

  // Best effort: the password is already changed, so a failure here should not
  // present as a failed reset. It only means older sessions outlive it.
  await signOutOtherSessions(supabase);

  revalidatePath("/", "layout");
  redirect("/login?notice=password-updated");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await adapterSignOut(supabase);
  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Starts an OAuth sign-in. The provider arrives from the submit button's
 * value, so it is validated rather than trusted — this ends up in a redirect,
 * and an unvalidated value has no business steering that.
 */
export async function signInWithProviderAction(
  formData: FormData,
): Promise<void> {
  const parsed = oauthProviderSchema.safeParse(formData.get("provider"));

  if (!parsed.success) {
    redirect("/login?error=unknown-provider");
  }

  const next = safeRedirect(formData.get("redirectTo")?.toString());
  const origin = await currentOrigin();
  const supabase = await createClient();

  const result = await signInWithOAuth(
    supabase,
    parsed.data,
    `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
  );

  if (!result.ok) {
    redirect("/login?error=oauth-failed");
  }

  redirect(result.url);
}
