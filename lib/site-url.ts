/**
 * The site's public origin, for sitemap, robots and metadataBase (VIB-165).
 *
 * Production builds use the live domain. Netlify sets no equivalent of
 * Vercel's production-URL variable, so the domain is a constant here.
 * NEXT_PUBLIC_SITE_URL overrides it if that ever needs to differ.
 */
export const PRODUCTION_ORIGIN = "https://www.viberation.dev";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === "production"
    ? PRODUCTION_ORIGIN
    : "http://localhost:3000");
