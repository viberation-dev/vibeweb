"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useOptimistic,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";

import { changeFilters, toolsHref, type ToolFilterChange, type ToolFilters } from "@/lib/tools-url";
import { keepScroll } from "@/lib/use-keep-scroll";

type ToolFiltersState = {
  /** The last choices made, which may still be loading. */
  filters: ToolFilters;
  go: (change: ToolFilterChange, method?: "push" | "replace") => void;
};

const ToolFiltersContext = createContext<ToolFiltersState | null>(null);

/**
 * The /tools filters, shared by the search box and the filter bar.
 *
 * As on /skills, each choice builds on the last one made, not on the page that
 * has loaded: a second choice made mid-load would otherwise drop the first.
 */
export function ToolFiltersProvider({ loaded, children }: { loaded: ToolFilters; children: ReactNode }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(loaded);

  function go(change: ToolFilterChange, method: "push" | "replace" = "push") {
    const next = changeFilters(filters, change);
    keepScroll();
    startTransition(() => {
      setFilters(next);
      router[method](toolsHref(next), { scroll: false });
    });
  }

  return <ToolFiltersContext value={{ filters, go }}>{children}</ToolFiltersContext>;
}

export function useToolFilters(): ToolFiltersState {
  const state = use(ToolFiltersContext);
  if (!state) throw new Error("useToolFilters needs a ToolFiltersProvider above it");
  return state;
}

/** A link that changes some filters and keeps the rest. */
export function ToolFilterLink({
  change,
  ...props
}: { change: ToolFilterChange } & Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "scroll">) {
  const { filters, go } = useToolFilters();
  return (
    <Link
      {...props}
      href={toolsHref(changeFilters(filters, change))}
      scroll={false}
      // Skipped for a new-tab click, which the browser handles from the href.
      onNavigate={(event) => {
        event.preventDefault();
        go(change);
      }}
    />
  );
}
