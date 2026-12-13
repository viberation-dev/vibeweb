/*
 * Routes where the AdSense script must never load. Alias-free so it runs
 * under plain `node --test`.
 *
 * Email links carry signed tokens in the URL (unsubscribe, password reset,
 * sign-in confirmation), and any script on the page can read them. Account
 * admin and onboarding pages show a member's own data. Add a prefix here whenever a new
 * route takes a token in its URL.
 */
const AD_FREE_PREFIXES = [
  "/email",
  "/auth",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/account",
  "/onboarding",
  "/admin",
] as const;

export function isAdFreePath(pathname: string): boolean {
  return AD_FREE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}
