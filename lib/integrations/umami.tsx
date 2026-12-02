import Script from "next/script";

/**
 * Umami Cloud page counts. Renders nothing until the website ID is set.
 *
 * Query strings and hashes are dropped because unsubscribe and sign-in links
 * carry tokens there. The domain list keeps previews and localhost out.
 * Any change to what this sends means updating the privacy page too.
 */
export function UmamiAnalytics() {
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  if (!websiteId) return null;

  return (
    <Script
      src="https://cloud.umami.is/script.js"
      data-website-id={websiteId}
      data-domains="www.viberation.dev"
      data-exclude-search="true"
      data-exclude-hash="true"
      data-do-not-track="true"
    />
  );
}
