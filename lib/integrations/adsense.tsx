"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

import { isAdFreePath } from "@/lib/ad-free-paths";

/** Google AdSense publisher ID. Public: it ships in the page and in public/ads.txt. */
export const ADSENSE_CLIENT = "ca-pub-2430806558356508";

/**
 * Loads AdSense when `enabled` (the layout passes DEPLOY_ENV === "production",
 * so previews and localhost serve no ads) and the route is not one that
 * carries a token in its URL or shows private data (lib/ad-free-paths.ts).
 * Pages reached by email link are always a fresh load, so the script is never
 * already running when a token arrives. A loaded script cannot be unloaded,
 * so client-side navigation from an ad page into an ad-free route does a full
 * reload instead, giving that route a document AdSense never ran in.
 *
 * Consent for EU/UK and US-state visitors comes from Google's own messages
 * (AdSense, Privacy & messaging). Any change means updating the privacy page.
 */
export function AdSense({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const adFree = !enabled || isAdFreePath(pathname);

  useEffect(() => {
    // adsbygoogle exists only once the script has run in this document.
    if (adFree && enabled && "adsbygoogle" in window) window.location.reload();
  }, [adFree, enabled]);

  if (adFree) return null;
  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
