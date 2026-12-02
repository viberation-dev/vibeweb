import Script from "next/script";

/**
 * Umami Cloud page counts. The website ID is public: it ships in the page.
 *
 * Query strings and hashes are dropped because unsubscribe and sign-in links
 * carry tokens there. The domain list keeps previews and localhost out.
 * Any change to what this sends means updating the privacy page too.
 */
export function UmamiAnalytics() {
  return (
    <Script
      src="https://cloud.umami.is/script.js"
      data-website-id="e136adb2-c32c-4e52-88a7-f839ef3daf29"
      data-domains="www.viberation.dev"
      data-exclude-search="true"
      data-exclude-hash="true"
      data-do-not-track="true"
    />
  );
}
