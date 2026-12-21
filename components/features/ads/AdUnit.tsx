"use client";

import { useEffect, useRef } from "react";

import { ADSENSE_CLIENT } from "@/lib/integrations/adsense";
import { AD_UNITS, type AdUnitKind } from "@/lib/ad-slots";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * One AdSense <ins> unit. The script itself is loaded once by the root
 * layout; pushing onto adsbygoogle asks it to fill this unit, and the queue
 * works whether or not the script has finished loading yet.
 */
export function AdUnit({
  unit,
  className,
}: {
  unit: AdUnitKind;
  className?: string;
}) {
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // An ad that fails to fill leaves an empty box, never a broken page.
    }
  }, []);

  const layout =
    unit === "inArticle"
      ? { "data-ad-layout": "in-article", "data-ad-format": "fluid" }
      : { "data-ad-format": "auto", "data-full-width-responsive": "true" };

  return (
    <aside aria-label="Advertisement" className={className}>
      <p className="text-muted-foreground mb-1 text-center text-[0.65rem] tracking-widest uppercase">
        Advertisement
      </p>
      <ins
        className="adsbygoogle"
        style={{
          display: "block",
          textAlign: unit === "inArticle" ? "center" : undefined,
        }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={AD_UNITS[unit]}
        {...layout}
      />
    </aside>
  );
}
