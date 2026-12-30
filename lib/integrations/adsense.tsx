"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";

import { isAdFreePath } from "@/lib/ad-free-paths";

/** Google AdSense publisher ID. Public: it ships in the page and in public/ads.txt. */
export const ADSENSE_CLIENT = "ca-pub-2430806558356508";

const noSubscription = () => () => {};
const pageRefusesAds = () => document.querySelector("[data-no-ads]") !== null;

/**
 * Loads AdSense when `enabled` (the layout passes DEPLOY_ENV === "production",
 * so previews and localhost serve no ads) and the route is not one that
 * carries a token in its URL or shows private data (lib/ad-free-paths.ts).
 * Pages reached by email link are always a fresh load, so the script is never
 * already running when a token arrives. A loaded script cannot be unloaded,
 * so client-side navigation from an ad page into an ad-free route does a full
 * reload instead, giving that route a document AdSense never ran in.
 *
 * A page can also opt out by rendering `data-no-ads` (course pages, and thin
 * tool pages, see lib/thin-tools.ts). That is about quality, not privacy, so it only keeps the
 * script from loading there; it does not force a reload when a reader arrives
 * from a page that already has it.
 *
 * Consent for EU/UK and US-state visitors comes from Google's own messages
 * (AdSense, Privacy & messaging). Any change means updating the privacy page.
 */
export function AdSense({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const adFree = !enabled || isAdFreePath(pathname);

  // React re-reads this after each navigation, once the new page is in the DOM.
  // The server says "refused", so the script waits for the browser's answer.
  const refused = useSyncExternalStore(
    noSubscription,
    pageRefusesAds,
    () => true,
  );

  useEffect(() => {
    // adsbygoogle exists only once the script has run in this document.
    if (adFree && enabled && "adsbygoogle" in window) window.location.reload();
  }, [adFree, enabled]);

  if (adFree || refused) return null;
  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
