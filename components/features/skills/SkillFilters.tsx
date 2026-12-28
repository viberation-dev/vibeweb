"use client";

import { IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

import { choiceClass } from "@/components/features/resource/pill";
import { useSkillFilters } from "@/components/features/skills/SkillFiltersProvider";
import { buttonVariants } from "@/components/ui/button";
import { countLabel } from "@/lib/plural";
import type { Tag } from "@/lib/queries/tags";
import {
  SKILL_AGENTS,
  SKILL_CATEGORIES,
  skillsHref,
  toSkillFilters,
  type SkillCategory,
  type SkillFilters as Filters,
} from "@/lib/skill-taxonomy";

type Props = {
  /** Per category, within the other active filters. Categories with none are hidden. */
  counts: Map<SkillCategory, number>;
  /** GitHub owners with at least one listed skill, alphabetical. */
  creators: string[];
  /** Use cases at least one listed skill has, alphabetical. */
  useCases: Tag[];
  /** How many skills the current filters show. */
  found: number;
};

/**
 * The control that had focus when its choice swapped the page. Each filtered
 * view is its own cached route, so the toolbar is replaced on every choice:
 * the new one puts focus back, as LiveSearchInput does for the search box.
 */
let handover: string | null = null;

/**
 * The /skills toolbar: category chips, then dropdowns for the agent, use case
 * and creator. Links and a GET form, so every filtered view has a URL and the
 * list stays server-rendered, like the tools directory.
 */
export function SkillFilters({ counts, creators, useCases, found }: Props) {
  const { filters, pending, go } = useSkillFilters();
  const toolbar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const section = toolbar.current;
    if (handover) document.getElementById(handover)?.focus({ preventScroll: true });
    handover = null;
    return () => {
      if (!section?.contains(document.activeElement)) return;
      handover = document.activeElement?.id || null;
      // The new toolbar mounts in this same commit. If none did, the reader left.
      queueMicrotask(() => {
        handover = null;
      });
    };
  }, []);

  /** Skipped for a new-tab click, which the browser handles from the href. */
  const linkTo = (next: Filters) => ({
    href: skillsHref(next),
    scroll: false,
    onNavigate: (event: { preventDefault: () => void }) => {
      event.preventDefault();
      go(next, "push");
    },
  });
  const pick = (name: "agent" | "use" | "creator") => (value: string) =>
    go(toSkillFilters({ ...filters, [name]: value }), "replace");

  const active = Boolean(filters.category || filters.agent || filters.creator || filters.use || filters.q);
  const categories = SKILL_CATEGORIES.filter(
    (category) => counts.has(category.value) || category.value === filters.category,
  );
  // The option's own spelling, so a hand-typed ?creator=OBRA still shows as selected.
  const creator = creators.find((name) => name.toLowerCase() === filters.creator?.toLowerCase()) ?? "";

  return (
    <section
      ref={toolbar}
      aria-label="Filter skills"
      aria-busy={pending || undefined}
      className="flex flex-col gap-3"
    >
      <nav aria-label="Skill categories">
        <ul className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              id="skills-category-all"
              {...linkTo({ ...filters, category: undefined })}
              aria-current={filters.category ? undefined : "true"}
              className={`${choiceClass(!filters.category)} inline-flex`}
            >
              All skills
            </Link>
          </li>
          {categories.map((category) => {
            const selected = filters.category === category.value;
            return (
              <li key={category.value}>
                <Link
                  id={`skills-category-${category.value}`}
                  {...linkTo({ ...filters, category: selected ? undefined : category.value })}
                  aria-current={selected ? "true" : undefined}
                  className={`${choiceClass(selected)} inline-flex gap-1`}
                >
                  {category.label}
                  <span className="tabular-nums opacity-80">{counts.get(category.value) ?? 0}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <form method="get" action="/skills" className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <FilterSelect
            name="agent"
            onPick={pick("agent")}
            label="Works with"
            value={filters.agent ?? ""}
            options={[
              { value: "", label: "Any agent" },
              ...SKILL_AGENTS.map((agent) => ({ value: agent.id, label: agent.label })),
            ]}
          />
          {useCases.length ? (
            <FilterSelect
              name="use"
              onPick={pick("use")}
              label="Use case"
              value={filters.use ?? ""}
              options={[
                { value: "", label: "Any use case" },
                ...useCases.map((useCase) => ({ value: useCase.slug, label: useCase.name })),
              ]}
            />
          ) : null}
          {creators.length ? (
            <FilterSelect
              name="creator"
              onPick={pick("creator")}
              label="Creator"
              value={creator}
              options={[
                { value: "", label: "Any creator" },
                ...creators.map((name) => ({ value: name, label: name })),
              ]}
            />
          ) : null}
          {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
          {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
          <noscript>
            <button type="submit" className={buttonVariants({ variant: "outline" })}>
              Apply
            </button>
          </noscript>
          {active ? (
            <Link
              {...linkTo({})}
              // This link goes as soon as nothing is filtered, so focus moves first.
              onNavigate={(event) => {
                document.getElementById("skills-category-all")?.focus({ preventScroll: true });
                linkTo({}).onNavigate(event);
              }}
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 px-1 text-xs font-medium"
            >
              <IconX aria-hidden className="size-3.5" />
              Clear filters
            </Link>
          ) : null}
        </form>
        <p aria-live="polite" className="text-muted-foreground font-mono text-xs tabular-nums">
          {countLabel(found, "skill")}
        </p>
      </div>
    </section>
  );
}

function FilterSelect({
  name,
  label,
  value,
  options,
  onPick,
}: {
  name: string;
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onPick: (value: string) => void;
}) {
  return (
    <select
      id={`skills-${name}`}
      name={name}
      aria-label={label}
      value={value}
      onChange={(event) => onPick(event.target.value)}
      className="border-border bg-card hover:border-primary focus-visible:border-primary focus-visible:ring-ring h-9 min-w-0 grow basis-[calc(50%-0.25rem)] cursor-pointer rounded-chip border px-3 text-base transition-colors focus-visible:ring-3 focus-visible:outline-none sm:h-8 sm:grow-0 sm:basis-auto sm:text-xs sm:font-medium"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
