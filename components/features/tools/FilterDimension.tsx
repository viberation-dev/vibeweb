"use client";

import {
  IconBriefcase,
  IconCategory,
  IconChevronDown,
  IconCircle,
  IconCircleDot,
} from "@tabler/icons-react";
import { startTransition, useOptimistic, useState } from "react";

import { MENU_NAME } from "@/components/features/nav/MenuDismiss";
import {
  ToolFilterLink,
  useToolFilters,
} from "@/components/features/tools/ToolFiltersProvider";
import type { ToolFilterChange } from "@/lib/tools-url";
import { cn } from "@/lib/utils";

type Dimension = "category" | "use";

export type FilterOption = {
  change: ToolFilterChange;
  label: string;
  active: boolean;
  /** How many tools carry it, whatever else is filtered. */
  count: number;
};

const DIMENSIONS = [
  {
    value: "category",
    label: "Category",
    all: "All categories",
    Icon: IconCategory,
  },
  {
    value: "use",
    label: "Use case",
    all: "All use cases",
    Icon: IconBriefcase,
  },
] as const;

/*
 * The last dimension picked by hand. Every filter change is a new page, so
 * component state alone would fall back to Category each time. Only written
 * in the browser, so the server always renders the default.
 */
let lastPicked: Dimension = "category";

function rememberPick(next: Dimension) {
  lastPicked = next;
}

/**
 * The Category / Use case switch and the options of whichever is on, as a
 * dropdown or as chips (2026-12 filter bar). Both are rendered, and the
 * attribute on <html> picks one, so a saved choice paints without a flash.
 *
 * Renders loose flex items: the bar around
 * it places them, since they sit in a different order on a phone.
 */
export function FilterDimension({
  options,
}: {
  options: Record<Dimension, FilterOption[]>;
}) {
  const { filters, go } = useToolFilters();
  /** The dimension filtered by, if any. */
  const active = filters.use ? "use" : filters.category ? "category" : undefined;
  const [picked, setPicked] = useState(lastPicked);
  const [mode, setMode] = useOptimistic<Dimension>(active ?? picked);

  // One dimension at a time: switching drops the other one's filter.
  const pick = (next: Dimension) => {
    rememberPick(next);
    startTransition(() => {
      setPicked(next);
      setMode(next);
      if (active && active !== next) {
        go({ category: null, use: null });
      }
    });
  };

  const { all, Icon } = DIMENSIONS.find((d) => d.value === mode)!;
  const items = options[mode];
  const current = items.find((item) => item.active);

  return (
    <>
      <div
        role="radiogroup"
        aria-label="Filter by"
        className="border-border bg-card order-1 inline-flex items-center gap-1 rounded-chip border p-0.5 md:p-1"
      >
        {DIMENSIONS.map(({ value, label }) => {
          const on = mode === value;
          return (
            <label
              key={value}
              className={cn(
                "has-focus-visible:outline-ring inline-flex cursor-pointer items-center gap-1.5 rounded-chip px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
                on
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <input
                type="radio"
                name="filter-dimension"
                value={value}
                checked={on}
                data-keep-focus={`by-${value}`}
                onChange={() => pick(value)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full border border-current",
                  on && "bg-current",
                )}
              />
              {label}
            </label>
          );
        })}
      </div>

      <details
        name={MENU_NAME}
        className="relative order-3 w-full md:order-2 md:w-auto [[data-filter-chips]_&]:hidden"
      >
        <summary className="border-border bg-card hover:border-primary flex cursor-pointer list-none items-center gap-1.5 rounded-chip border px-3 py-1.5 text-xs font-medium transition-colors md:min-w-52 md:px-4 [&::-webkit-details-marker]:hidden">
          <Icon aria-hidden className="text-primary size-4 shrink-0" />
          <span className="flex-1 truncate">{current?.label ?? all}</span>
          <IconChevronDown
            aria-hidden
            className="text-muted-foreground size-4 shrink-0"
          />
        </summary>
        <ul className="bg-card border-border absolute left-0 z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border p-1 shadow-md md:w-72">
          {items.map((item) => {
            const Dot = item.active ? IconCircleDot : IconCircle;
            return (
              <li key={item.label}>
                <ToolFilterLink
                  change={item.change}
                  data-keep-focus={`menu-${item.label}`}
                  aria-current={item.active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium",
                    item.active
                      ? "bg-primary/10 text-primary-ink"
                      : "hover:bg-secondary",
                  )}
                >
                  <Dot aria-hidden className="size-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-muted-foreground font-mono text-[0.6875rem] tabular-nums">
                    {item.count}
                    <span className="sr-only"> tools</span>
                  </span>
                </ToolFilterLink>
              </li>
            );
          })}
        </ul>
      </details>

      <div
        role="group"
        aria-label={mode === "use" ? "Use cases" : "Categories"}
        className="order-3 hidden w-full flex-wrap items-center gap-1.5 md:order-7 [[data-filter-chips]_&]:flex"
      >
        {items.map((item, index) => (
          <ToolFilterLink
            key={item.label}
            change={item.change}
            data-keep-focus={`chip-${item.label}`}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "focus-visible:outline-ring rounded-chip border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
              item.active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground",
            )}
          >
            {index === 0 ? "All" : item.label}
          </ToolFilterLink>
        ))}
      </div>
    </>
  );
}
