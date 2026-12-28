"use client";

import { useLayoutEffect } from "react";

import { useKeepScroll } from "@/lib/use-keep-scroll";

/** The filter that had focus when its choice swapped the page. */
let handover: string | null = null;

/**
 * Keeps keyboard focus and the scroll position on the /tools filters, the
 * /compare workbench and a tool page's model picker. Each choice is its own
 * cached route, so it replaces the whole page, focused link included. The new
 * page focuses the control with the same `data-keep-focus`,
 * or its menu's button, since a new page's menus start closed, or the filter
 * bar when the chosen control is gone, such as a removed chip.
 *
 * Give it the page's URL as `key` and render it before the controls: it then
 * remounts on every choice, and reads the focus before a chip is removed.
 */
export function KeepFilterFocus() {
  useKeepScroll();
  useLayoutEffect(() => {
    if (handover) {
      const find = (name: string) =>
        document.querySelector<HTMLElement>(
          `[data-keep-focus="${CSS.escape(name)}"]`,
        );
      const control = find(handover) ?? find("filter-bar");
      const button = control
        ?.closest("details:not([open])")
        ?.querySelector("summary");
      (button ?? control)?.focus({ preventScroll: true });
      handover = null;
    }
    return () => {
      const active = document.activeElement;
      handover = (active instanceof HTMLElement && active.dataset.keepFocus) || null;
      // The new page mounts in this same commit. If none did, the reader left.
      queueMicrotask(() => {
        handover = null;
      });
    };
  }, []);

  return null;
}
