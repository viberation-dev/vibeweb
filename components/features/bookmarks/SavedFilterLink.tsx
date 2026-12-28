"use client";

import { IconBookmark, IconBookmarkFilled } from "@tabler/icons-react";

import { useSaved } from "@/components/features/bookmarks/BookmarksProvider";
import { ToolFilterLink } from "@/components/features/tools/ToolFiltersProvider";
import { cn } from "@/lib/utils";

/**
 * "Saved 3": narrows a listing to the reader's saved items and back
 * (2026-12 directory redesign). A link rather than a button, so the filter
 * lives in the URL like every other one. The count comes from the
 * BookmarksProvider the listing already loads, so it is 0 when signed out.
 */
export function SavedFilterLink({ on }: { on: boolean }) {
  const count = useSaved()?.count ?? 0;
  const Icon = on ? IconBookmarkFilled : IconBookmark;

  return (
    <ToolFilterLink
      change={{ saved: !on }}
      data-keep-focus="saved"
      aria-label={on ? "Show all tools" : `Show saved tools (${count})`}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-chip border px-3 text-xs font-medium transition-colors md:h-8",
        on
          ? "border-primary bg-primary/10 text-primary-ink"
          : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon aria-hidden className="size-4" />
      <span className="max-md:hidden">Saved</span>
      <span className="text-primary tabular-nums">{count}</span>
    </ToolFilterLink>
  );
}
