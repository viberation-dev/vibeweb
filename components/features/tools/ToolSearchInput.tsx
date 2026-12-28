"use client";

import { LiveSearchInput } from "@/components/features/tools/LiveSearchInput";
import { useToolFilters } from "@/components/features/tools/ToolFiltersProvider";

/** The /tools search box. Its form keeps the other filters as hidden fields. */
export function ToolSearchInput(props: { id: string; placeholder: string; className?: string }) {
  const { filters, go } = useToolFilters();
  const q = filters.q ?? "";
  return (
    <LiveSearchInput
      {...props}
      defaultValue={q}
      query={q}
      onSearch={(next) => go({ q: next.trim() || null }, "replace")}
    />
  );
}
