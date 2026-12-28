"use client";

import { useSkillFilters } from "@/components/features/skills/SkillFiltersProvider";
import { LiveSearchInput } from "@/components/features/tools/LiveSearchInput";
import { toSkillFilters } from "@/lib/skill-taxonomy";

/** The /skills search box, plus the other filters as fields so Enter keeps them too. */
export function SkillSearchInput(props: { id: string; placeholder: string; className?: string }) {
  const { filters, go } = useSkillFilters();
  const q = filters.q ?? "";
  return (
    <>
      <LiveSearchInput
        {...props}
        defaultValue={q}
        query={q}
        onSearch={(next) => go(toSkillFilters({ ...filters, q: next }), "replace")}
      />
      {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
      {filters.agent ? <input type="hidden" name="agent" value={filters.agent} /> : null}
      {filters.creator ? <input type="hidden" name="creator" value={filters.creator} /> : null}
      {filters.use ? <input type="hidden" name="use" value={filters.use} /> : null}
    </>
  );
}
