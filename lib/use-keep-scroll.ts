"use client";

import { useLayoutEffect } from "react";

/** True from a filter choice until the reader follows some other link. */
let keep = false;
let mounted = 0;

/** Call when a filter choice or a search is about to change the page. */
export function keepScroll() {
  if (mounted) keep = true;
}

/**
 * Keeps the scroll position while filters change a listing.
 *
 * Each filtered view is its own cached route behind a rewrite. When Next meets
 * a rewrite it did not predict it retries the navigation, and the retry drops
 * `scroll: false` and goes to the top (16.5.3, server-patch-reducer). Whether
 * that happens, and whether it swaps the page once or twice, depends on
 * timing, so every swap after a choice puts the scroll back.
 *
 * Use it in a component that remounts with the listing. Controls either call
 * keepScroll() or carry `data-keep-focus`; other links still go to the top.
 */
export function useKeepScroll() {
  // Every render, not only on mount: a choice made while another still loads
  // can end on the page already open, which Next scrolls without a remount.
  useLayoutEffect(() => {
    if (!keep) return;
    const top = window.scrollY;
    // After Next's own scroll, which runs later in this commit, and before paint.
    queueMicrotask(() => window.scrollTo({ top, behavior: "instant" }));
  });

  useLayoutEffect(() => {
    mounted += 1;

    const onClick = (event: MouseEvent) => {
      const control =
        event.target instanceof Element &&
        event.target.closest("a, [data-keep-focus]");
      if (control) keep = control.hasAttribute("data-keep-focus");
    };
    const onBack = () => {
      keep = false;
    };
    // Capture: before a control's own handler, which may call keepScroll().
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onBack);
      mounted -= 1;
      // The new page mounts in this same commit. If none did, the reader left.
      queueMicrotask(() => {
        if (!mounted) keep = false;
      });
    };
  }, []);
}
