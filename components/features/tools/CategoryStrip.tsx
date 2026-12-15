"use client";

import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type StripItem = { href: string; label: string; active: boolean };

const round =
  "border-border bg-card text-muted-foreground hover:text-foreground hover:border-muted-foreground/40 inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors";

/**
 * The directory's category chips in one scrolling line, with arrows and an
 * "All categories" toggle that wraps them instead (2026-12 listing
 * redesign). The chips are server-built links, so filtering works without
 * JavaScript; this only scrolls and expands.
 */
export function CategoryStrip({ items }: { items: StripItem[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  // Bring the selected category into view: it can sit past the right edge.
  useEffect(() => {
    strip.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, []);

  const scroll = (left: number) =>
    strip.current?.scrollBy({ left, behavior: "smooth" });

  return (
    <div className="flex items-center gap-1.5">
      {expanded ? null : (
        <button
          type="button"
          onClick={() => scroll(-240)}
          aria-label="Scroll categories left"
          className={cn(round, "max-sm:hidden")}
        >
          <IconChevronLeft aria-hidden className="size-4" />
        </button>
      )}

      <div
        ref={strip}
        role="group"
        aria-label="Filter by category"
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 py-0.5",
          expanded
            ? "flex-wrap"
            : "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "focus-visible:outline-ring inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
              item.active
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {expanded ? null : (
        <button
          type="button"
          onClick={() => scroll(240)}
          aria-label="Scroll categories right"
          className={cn(round, "max-sm:hidden")}
        >
          <IconChevronRight aria-hidden className="size-4" />
        </button>
      )}

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="border-border bg-secondary hover:border-primary inline-flex shrink-0 items-center gap-1 self-start rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors"
      >
        {expanded ? "Show less" : "All categories"}
        {expanded ? (
          <IconChevronUp aria-hidden className="size-3.5" />
        ) : (
          <IconChevronDown aria-hidden className="size-3.5" />
        )}
      </button>
    </div>
  );
}
