import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Route prefixes that require a signed-in user. Everything else is public —
 * the directory and Learn content are readable by visitors by design.
 *
 * /admin needs more than this: it is staff-only, and `app_role` lives in
 * `profiles`, which middleware would have to make a second query to read on
 * every request. So this handles the signed-out half at the edge and
 * requireStaff() in lib/staff.ts does the staff half on the page itself.
 */
const PROTECTED_PREFIXES = [
  "/account",
  "/onboarding",
  "/admin",
] as const;

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Refreshes the Supabase auth token on every request and gates protected
 * routes.
 *
 * Server Components cannot write cookies, so without this the access token
 * would expire and never renew. Two things here are load-bearing and easy to
 * break while tidying:
 *
 *  1. `supabaseResponse` must be returned largely as-is. Building a fresh
 *     NextResponse without copying its cookies across drops the refreshed
 *     session and silently signs the user out.
 *  2. Nothing must run between createServerClient() and getUser(). getUser()
 *     is what actually revalidates the token against Supabase; anything
 *     awaited in between risks racing the cookie write.
 */
/** Whether the request carries a Supabase auth cookie, live or expired. */
export function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
}

/**
 * `rewriteTo`, when given, serves that URL in place of the requested one,
 * with the refreshed cookies still attached.
 */
export async function updateSession(
  request: NextRequest,
  rewriteTo?: URL,
): Promise<NextResponse> {
  const forward = () =>
    rewriteTo
      ? NextResponse.rewrite(rewriteTo, { request })
      : NextResponse.next({ request });

  /*
   * No auth cookie means no session to refresh, so a visitor costs nothing
   * here. That was a Supabase round trip on every public page view.
   */
  if (!hasAuthCookie(request)) {
    return isProtected(request.nextUrl.pathname)
      ? redirectToLogin(request)
      : forward();
  }

  let supabaseResponse = forward();

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = forward();
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected(request.nextUrl.pathname)) {
    return redirectToLogin(request);
  }

  return supabaseResponse;
}

function redirectToLogin(request: NextRequest): NextResponse {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = "/login";
  // Send them back where they were heading once they have signed in.
  redirectUrl.searchParams.set("redirectTo", request.nextUrl.pathname);
  return NextResponse.redirect(redirectUrl);
}
