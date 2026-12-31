import { NextResponse, type NextRequest } from "next/server";

import {
  hasAuthCookie,
  updateSession,
} from "@/lib/integrations/supabase/middleware";
import {
  checkPage,
  crawlTrimmed,
  isDeclaredBot,
  JS_COOKIE,
} from "@/lib/crawl-guard";

/*
 * Next 16 calls this file proxy.ts and warns about the old name at build. Do
 * not rename it yet: proxy.ts runs on Node, which Netlify can fail to package
 * (opennextjs/opennextjs-netlify#3575). middleware.ts stays on the edge.
 */
export async function middleware(request: NextRequest) {
  // See lib/crawl-guard: filter combinations only for real browsers.
  if (!request.cookies.has(JS_COOKIE) && !hasAuthCookie(request)) {
    const trimmed = crawlTrimmed(request.nextUrl);
    if (trimmed && isDeclaredBot(request.headers.get("user-agent"))) {
      return NextResponse.redirect(trimmed, 307);
    }
    if (trimmed) {
      return new NextResponse(checkPage(trimmed), {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "private, no-store",
        },
      });
    }
  }
  return updateSession(request, cachedRoute(request));
}

/**
 * `/` with an auth cookie is served by /home, the member homepage, with the
 * URL and `?feed=` kept. Without one it stays /, which renders the same for
 * everyone and so is cached. Reading the session on / itself would run a
 * server function on every hit, which is what used up the hosting allowance.
 * (/tools is cached the same way, by rewrites in next.config.)
 */
function cachedRoute(request: NextRequest): URL | undefined {
  if (request.nextUrl.pathname !== "/" || !hasAuthCookie(request)) {
    return undefined;
  }
  const url = request.nextUrl.clone();
  url.pathname = "/home";
  return url;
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
