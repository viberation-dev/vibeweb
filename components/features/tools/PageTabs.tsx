"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type PageTab = {
  id: string;
  label: string;
  /** What a phone shows, where four full labels do not fit. */
  shortLabel?: string;
  icon: ReactNode;
  panel: ReactNode;
};

/**
 * Task tabs on a detail page (2026-12 tool page redesign). Every panel is
 * rendered on the server and stays in the HTML, so search engines and
 * no-JavaScript readers still get the whole page; the tabs only choose
 * which one shows. The open tab rides in the URL hash, so it can be linked.
 */
export function PageTabs({ tabs, label }: { tabs: PageTab[]; label: string }) {
  const [active, setActive] = useState(tabs[0].id);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (tabs.some((t) => t.id === id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  function choose(id: string) {
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
  }

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    choose(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div
        role="tablist"
        aria-label={label}
        className="border-border flex flex-wrap gap-1 border-b pb-3 sm:gap-2"
      >
        {tabs.map((tab, i) => {
          const on = tab.id === active;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`panel-${tab.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => choose(tab.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "focus-visible:ring-ring inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:outline-none sm:px-4 sm:py-1 sm:text-sm sm:leading-5 sm:font-semibold",
                on
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-primary",
              )}
            >
              <span aria-hidden className="[&_svg]:size-4 sm:[&_svg]:size-4.5">
                {tab.icon}
              </span>
              {tab.shortLabel ? (
                <>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </>
              ) : (
                tab.label
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <section
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={tab.id !== active}
        >
          {tab.panel}
        </section>
      ))}
    </div>
  );
}
