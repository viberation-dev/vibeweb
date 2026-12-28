"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useOptimistic, useTransition, type ReactNode } from "react";

import { skillsHref, type SkillFilters } from "@/lib/skill-taxonomy";
import { keepScroll, useKeepScroll } from "@/lib/use-keep-scroll";

type SkillFiltersState = {
  /** The last choices made, which may still be loading. */
  filters: SkillFilters;
  pending: boolean;
  go: (next: SkillFilters, method: "push" | "replace") => void;
};

const SkillFiltersContext = createContext<SkillFiltersState | null>(null);

/**
 * The /skills filters, shared by the search box and the toolbar.
 *
 * Both work from the last choice made, not from the page that has loaded: a
 * second choice made mid-load would otherwise drop the first.
 */
export function SkillFiltersProvider({ loaded, children }: { loaded: SkillFilters; children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(loaded);

  useKeepScroll();

  function go(next: SkillFilters, method: "push" | "replace") {
    keepScroll();
    startTransition(() => {
      setFilters(next);
      router[method](skillsHref(next), { scroll: false });
    });
  }

  return <SkillFiltersContext value={{ filters, pending, go }}>{children}</SkillFiltersContext>;
}

export function useSkillFilters(): SkillFiltersState {
  const state = use(SkillFiltersContext);
  if (!state) throw new Error("useSkillFilters needs a SkillFiltersProvider above it");
  return state;
}
