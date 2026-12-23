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
  "border-border bg-card text-muted-foreground hover:text-foreground hover:border-muted-foreground/40 inline-flex size-8 shrink-0 items-center justify-center rounded-chip border transition-colors";

/**
 * A row of filter chips (categories, or use cases) in one scrolling line, with arrows and an
 * "All categories" toggle that wraps them instead (2026-12 listing
 * redesign). The chips are server-built links, so filtering works without
 * JavaScript; this only scrolls and expands.
 */
export function CategoryStrip({
  items,
  noun = "categories",
  title,
}: {
  items: StripItem[];
  /** Plural noun for the labels: "Scroll categories left", "All categories". */
  noun?: string;
  /** A short visible label before the chips, e.g. "Use case". */
  title?: string;
}) {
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
      {title ? (
        <span className="text-muted-foreground w-16 shrink-0 self-start py-1 text-xs font-medium max-sm:hidden">
          {title}
        </span>
      ) : null}
      {expanded ? null : (
        <button
          type="button"
          onClick={() => scroll(-240)}
          aria-label={`Scroll ${noun} left`}
          className={cn(round, "max-sm:hidden")}
        >
          <IconChevronLeft aria-hidden className="size-4" />
        </button>
      )}

      <div
        ref={strip}
        role="group"
        aria-label={`Filter by ${title?.toLowerCase() ?? "category"}`}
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
              "focus-visible:outline-ring inline-flex shrink-0 items-center rounded-chip border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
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
          aria-label={`Scroll ${noun} right`}
          className={cn(round, "max-sm:hidden")}
        >
          <IconChevronRight aria-hidden className="size-4" />
        </button>
      )}

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="border-border bg-secondary hover:border-primary inline-flex shrink-0 items-center gap-1 self-start rounded-chip border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors"
      >
        {expanded ? "Show less" : `All ${noun}`}
        {expanded ? (
          <IconChevronUp aria-hidden className="size-3.5" />
        ) : (
          <IconChevronDown aria-hidden className="size-3.5" />
        )}
      </button>
    </div>
  );
}
