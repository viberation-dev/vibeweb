"use client";

import { useEffect, useState } from "react";

import type { OutlineEntry } from "@/lib/article-outline";
import { cn } from "@/lib/utils";

/**
 * The "On this page" list, with the section being read marked.
 *
 * The outline arrives from the server, built from the same heading blocks
 * that render the headings, so the links are complete on first paint and
 * match the anchors exactly. Only the marker needs the client.
 */
export function ArticleToc({ entries, compact = false }: { entries: OutlineEntry[]; compact?: boolean }) {
  const [activeId, setActiveId] = useState<string | null>(entries[0]?.id ?? null);

  useEffect(() => {
    const headings = entries
      .map((entry) => document.getElementById(entry.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!headings.length) return;

    /*
     * The observed area runs from far above the page down to 45% of the
     * viewport, so a heading intersects exactly when it is at or above that
     * reading line. The last such heading is the section being read. A band
     * that stopped at the top of the screen would miss headings a jump skips
     * over, and leave the marker behind when scrolling back up.
     */
    const passed = new Set<string>();
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting) passed.add(record.target.id);
          else passed.delete(record.target.id);
        }
        const current = headings.findLast((heading) => passed.has(heading.id)) ?? headings[0];
        setActiveId(current.id);
      },
      { rootMargin: "1000000px 0px -55% 0px" },
    );

    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [entries]);

  return (
    <nav aria-label="On this page">
      <ul className="flex flex-col gap-1">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={entry.id === activeId ? "location" : undefined}
              className={cn(
                "block rounded-md px-2 text-[13px] leading-[18px] transition-colors",
                compact ? "py-1" : "py-1.5",
                entry.level === 3 && "pl-5",
                entry.id === activeId
                  ? "bg-primary/5 text-primary-ink dark:bg-primary/10"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {entry.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
