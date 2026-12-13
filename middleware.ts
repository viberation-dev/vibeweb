import type { NextRequest } from "next/server";

import {
  hasAuthCookie,
  updateSession,
} from "@/lib/integrations/supabase/middleware";
import { toolsListingKey } from "@/lib/tools-url";

export async function middleware(request: NextRequest) {
  return updateSession(request, cachedRoute(request));
}

/**
 * Points the two busiest pages at routes that can be cached, keeping the URL
 * the reader asked for. Reading the query string or the session on the page
 * itself would run a server function on every hit, which is what used up
 * the hosting allowance.
 *
 *  - `/` with an auth cookie goes to /home, the member homepage. Without one
 *    it stays /, which renders the same for everyone and is cached.
 *  - `/tools?…` goes to /tools/directory/[key], one cached page per filter
 *    set. A search (`q`) stays on /tools and renders per request.
 *
 * The rest of the query string rides along, so `?feed=` still reaches
 * /home. A cached route ignores what it does not read.
 */
function cachedRoute(request: NextRequest): URL | undefined {
  const { pathname, searchParams } = request.nextUrl;
  const url = request.nextUrl.clone();
  if (pathname === "/" && hasAuthCookie(request)) {
    url.pathname = "/home";
    return url;
  }
  if (pathname === "/tools") {
    const key = toolsListingKey(searchParams);
    if (!key) return undefined;
    url.pathname = `/tools/directory/${key}`;
    return url;
  }
  return undefined;
}

export const config = {
  matcher: [
    /*
     * Every path except static assets, image files and /go. Auth cookies
     * only matter for documents, and running this on every icon request
     * would burn Supabase calls for nothing.
     *
     * /go is excluded because it is the outbound redirect: it never reads a
     * session, and the visitor is standing still until it answers. Refreshing
     * an auth token first would put a Supabase round trip in front of every
     * affiliate click for no one's benefit.
     */
    "/((?!_next/static|_next/image|favicon.ico|go/|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
