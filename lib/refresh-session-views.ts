import { revalidatePath } from "next/cache";

/**
 * After a sign-in, sign-out or profile change, from a server action.
 *
 * Any revalidatePath in a server action clears the browser's whole router
 * cache, which is all a session change needs: public pages do not read the
 * session (SiteChrome and BookmarksProvider fill that in in the browser).
 * `revalidatePath("/", "layout")` did that too, but also threw away every
 * cached page on the server and CDN, so each sign-in re-rendered the site.
 * /account renders per request anyway, so clearing it costs nothing.
 */
export function refreshSessionViews(): void {
  revalidatePath("/account", "layout");
}
