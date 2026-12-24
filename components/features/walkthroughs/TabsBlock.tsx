"use client";

import { useEffect, useId, useState } from "react";

import { cn } from "@/lib/utils";
import { osFromPlatform } from "@/lib/walkthroughs";

type Props = {
  label: string;
  detect?: "os";
  /** Panels arrive already rendered on the server; this only picks one. */
  tabs: { key: string; title: string; content: React.ReactNode }[];
};

/*
 * Remembered per question, so the key is the block's label. Storage can be
 * blocked; then every block simply opens on its first tab, as before.
 */
const choiceKey = (label: string) => `viberation:choice:${label}`;

function readChoice(label: string): string | null {
  try {
    return window.localStorage.getItem(choiceKey(label));
  } catch {
    return null;
  }
}

function saveChoice(label: string, key: string) {
  try {
    window.localStorage.setItem(choiceKey(label), key);
  } catch {
    // Nothing to do: the tab still switched.
  }
}

/**
 * Alternatives the reader picks one of (VIB-162), such as their operating
 * system or a host. Every panel is in the HTML and inactive ones are
 * `hidden`, so switching is instant and nothing refetches.
 */
export function TabsBlock({ label, detect, tabs }: Props) {
  const [active, setActive] = useState(0);
  const id = useId();

  useEffect(() => {
    if (detect !== "os") {
      // A choice made once holds for every block that asks the same question:
      // answer "Whose site is it?" in step 1 and step 3 opens on that answer.
      const index = tabs.findIndex((tab) => tab.key === readChoice(label));
      if (index > 0) setActive(index);
      return;
    }
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const os = osFromPlatform(nav.userAgentData?.platform || nav.platform || nav.userAgent);
    const index = tabs.findIndex((tab) => tab.key === os);
    // After hydration: the server cannot know the visitor's OS.
    if (index > 0) setActive(index);
  }, [detect, label, tabs]);

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <div className="bg-muted/50 dark:bg-muted flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2">
        <p className="text-xs font-medium">{label}</p>
        <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
          {tabs.map((tab, i) => (
            <button
              key={tab.key}
              id={`${id}-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls={`${id}-panel-${tab.key}`}
              onClick={() => {
                setActive(i);
                if (detect !== "os") saveChoice(label, tab.key);
              }}
              className={cn(
                "bg-card text-muted-foreground hover:text-foreground cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                i === active && "bg-primary text-primary-foreground hover:text-primary-foreground border-transparent",
              )}
            >
              {tab.title}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.key}
          id={`${id}-panel-${tab.key}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab.key}`}
          hidden={i !== active}
          className="reading-type flex flex-col gap-3 p-4"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
