"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useOptimistic,
  useTransition,
  type ReactNode,
} from "react";

import { skillsHref, type SkillFilters } from "@/lib/skill-taxonomy";

type SkillFiltersState = {
  /** The last choices made, which may still be loading. */
  filters: SkillFilters;
  pending: boolean;
  go: (next: SkillFilters, method: "push" | "replace") => void;
};

const SkillFiltersContext = createContext<SkillFiltersState | null>(null);

/**
 * True while a filter choice loads. Next retries a navigation that a rewrite
 * sent to another route, and the retry drops `scroll: false` and goes to the
 * top (16.5.3, server-patch-reducer), so the provider that mounts for the new
 * page puts the scroll back. Other links still go to the top.
 */
let choosing = false;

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

  useLayoutEffect(() => {
    if (choosing) {
      choosing = false;
      const top = window.scrollY;
      // After Next's own scroll, which runs later in this commit, and before paint.
      queueMicrotask(() => window.scrollTo({ top, behavior: "instant" }));
    }
    // The new page mounts in this same commit. If none did, the reader left.
    return () =>
      queueMicrotask(() => {
        choosing = false;
      });
  }, []);
  // A choice that kept this page mounted has nothing to put back.
  useEffect(() => {
    if (!pending) choosing = false;
  }, [pending]);

  function go(next: SkillFilters, method: "push" | "replace") {
    choosing = true;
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
