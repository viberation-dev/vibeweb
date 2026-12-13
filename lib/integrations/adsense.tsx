import Script from "next/script";

/** Google AdSense publisher ID. Public: it ships in the page and in public/ads.txt. */
export const ADSENSE_CLIENT = "ca-pub-2430806558356508";

/**
 * Loads AdSense on the live site only, so previews and localhost serve no ads.
 * Consent for EU/UK visitors comes from Google's own CMP (AdSense → Privacy &
 * messaging), not from code here. Any change means updating the privacy page.
 */
export function AdSense() {
  if (process.env.DEPLOY_ENV !== "production") return null;
  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
