"use client";

import {
  IconArrowUpRight,
  IconBook2,
  IconChevronDown,
  IconPuzzle,
  IconSearch,
} from "@tabler/icons-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import { choiceClass } from "@/components/features/resource/pill";
import { SlashToFocus } from "@/components/features/tools/SlashToFocus";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/integrations/supabase/client";
import {
  CONTENT_PILLARS,
  LEARN_TYPES,
  learnHref,
  matchesLearnFilters,
  toContentPillar,
  toContentType,
  type ContentPillar,
  type ContentType,
} from "@/lib/learn";
import { countLabel } from "@/lib/plural";
import { getProfile } from "@/lib/queries/profiles";
import {
  ALL_LEVELS,
  ROLE_LEVELS,
  resolveRoleLevel,
  toLevelParam,
  type LevelParam,
  type RoleLevel,
} from "@/lib/role-level";

export type LearnItem = {
  id: string;
  type: ContentType;
  pillar: ContentPillar | null;
  level: RoleLevel | null;
  /** Title, summary, pillar and type: what the search box reads. */
  text: string;
  card: ReactNode;
};

type UrlFilters = {
  type?: ContentType;
  pillar?: ContentPillar;
  level?: LevelParam;
};

/**
 * The /learn search box, filters, featured guide and grid.
 *
 * Every piece is already on the page, so filtering is instant and the page
 * stays one cached copy. Type, pillar and level live in the URL, because the
 * sidebar and every article link into them; the search text does not.
 */
export function LearnBrowser({
  items,
  featured,
  blogCount,
}: {
  items: LearnItem[];
  featured: ReactNode;
  /** Announcements live on /blog, so theirs is a link, not a filter. */
  blogCount: number;
}) {
  const [filters, setFilters] = useState<UrlFilters>({});
  const [query, setQuery] = useState("");
  const memberLevel = useMemberLevel();
  const all = useRef<HTMLButtonElement>(null);

  const { type, pillar } = filters;
  // A member's own tier is the default until they pick one (VIB-34).
  const level = resolveRoleLevel(filters.level, memberLevel);
  const found = items.filter((item) =>
    matchesLearnFilters(item, { type, pillar, level, query }),
  );

  function apply(change: UrlFilters) {
    const next = { ...filters, ...change };
    setFilters(next);
    // Next keeps useSearchParams in step with this, so the sidebar follows.
    window.history.replaceState(null, "", learnHref(next));
  }

  // "All" has to be said out loud only when a member's own tier would apply.
  const anyLevel = memberLevel ? ALL_LEVELS : undefined;
  const count = (value: ContentType) =>
    items.filter((item) => item.type === value).length;

  return (
    <>
      <Suspense>
        <UrlSync onChange={setFilters} />
      </Suspense>
      <SlashToFocus targetId="filter-learn" />

      <Link
        href="/skills"
        className="text-muted-foreground hover:text-primary inline-flex w-fit items-center gap-1 text-xs font-medium transition-colors md:hidden"
      >
        <IconPuzzle aria-hidden className="size-4" />
        Skills directory
      </Link>

      <section className="flex flex-col justify-between gap-3 md:flex-row md:items-end md:gap-6">
        <div className="flex max-w-xl flex-col gap-1">
          <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
            Learn to build with AI
          </h1>
          <p className="text-muted-foreground text-sm text-pretty md:text-base">
            Plain-English guides, cheatsheets and free courses on coding CLIs,
            MCP servers, agent skills and shipping software that holds up.
          </p>
        </div>
        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="w-full shrink-0 md:w-72 lg:w-80"
        >
          <label htmlFor="filter-learn" className="sr-only">
            Search guides, cheatsheets and courses
          </label>
          <div className="bg-card border-border focus-within:border-primary focus-within:ring-primary/15 flex items-center gap-2 rounded-full border px-3 py-2 transition-colors focus-within:ring-2">
            <IconSearch
              aria-hidden
              className="text-muted-foreground size-4.5 shrink-0"
            />
            <input
              id="filter-learn"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search guides, MCP, skills…"
              autoComplete="off"
              className="placeholder:text-muted-foreground w-full bg-transparent text-base outline-none md:text-sm"
            />
            <kbd className="bg-secondary border-border text-muted-foreground rounded-md border px-2 py-0.5 text-[0.6875rem] font-medium max-md:hidden">
              /
            </kbd>
          </div>
        </form>
      </section>

      {/* Out of the way while searching, so results sit under the box. */}
      {query.trim() ? null : featured}

      <section
        aria-label="Filter guides"
        className="flex flex-col justify-between gap-2 md:gap-3 lg:flex-row lg:items-center"
      >
        <div
          role="group"
          aria-label="Format"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            ref={all}
            type="button"
            aria-pressed={!type}
            onClick={() => apply({ type: undefined })}
            className={choiceClass(!type)}
          >
            All ({items.length})
          </button>
          {LEARN_TYPES.filter(({ value }) => count(value)).map(
            ({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={type === value}
                onClick={() => apply({ type: value })}
                className={choiceClass(type === value)}
              >
                {label} ({count(value)})
              </button>
            ),
          )}
          {blogCount ? (
            <Link
              href="/blog"
              className={`${choiceClass(false)} inline-flex items-center gap-0.5`}
            >
              Blog ({blogCount})
              <IconArrowUpRight aria-hidden className="size-3.5" />
            </Link>
          ) : null}
        </div>

        <div className="grid shrink-0 grid-cols-2 items-center gap-1.5 md:flex md:gap-2">
          <FilterSelect
            label="Topic"
            value={pillar ?? ""}
            onChange={(value) => apply({ pillar: toContentPillar(value) })}
          >
            <option value="">All topics</option>
            {CONTENT_PILLARS.filter(
              // The sidebar links to pillars with nothing in them yet.
              ({ value }) =>
                value === pillar || items.some((item) => item.pillar === value),
            ).map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Level"
            value={level ?? ""}
            onChange={(value) =>
              apply({ level: toLevelParam(value) ?? anyLevel })
            }
          >
            <option value="">All levels</option>
            {ROLE_LEVELS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
          <p
            aria-live="polite"
            className="text-muted-foreground font-mono text-[0.6875rem] whitespace-nowrap tabular-nums max-md:col-span-2 md:px-1"
          >
            {countLabel(found.length, "resource")}
          </p>
        </div>
      </section>

      {found.length ? (
        <section aria-labelledby="all-resources">
          <h2 id="all-resources" className="sr-only">
            All learning resources
          </h2>
          <ul className="grid gap-gutter-sm md:grid-cols-2 md:gap-gutter-xl lg:grid-cols-3">
            {found.map((item) => (
              <li key={item.id}>{item.card}</li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="bg-card border-border flex flex-col items-center gap-3 rounded-2xl border p-8 text-center">
          <IconBook2 aria-hidden className="text-muted-foreground size-8" />
          <h2 className="font-heading text-lg font-semibold">
            Nothing matches that yet
          </h2>
          <p className="text-muted-foreground text-sm">
            Try a different word, or another topic or level.
          </p>
          <Button
            className="rounded-chip px-5"
            onClick={() => {
              // This button goes, so its focus moves to the filter it chose.
              all.current?.focus({ preventScroll: true });
              setQuery("");
              apply({ type: undefined, pillar: undefined, level: anyLevel });
            }}
          >
            Show all resources
          </Button>
        </div>
      )}
    </>
  );
}

/**
 * Reads the filters out of the URL. Its own component because
 * useSearchParams empties everything up to its Suspense boundary from a
 * cached page's HTML, and the grid has to stay in it.
 */
function UrlSync({ onChange }: { onChange: (filters: UrlFilters) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    // Unknown values are dropped: a stale link still shows the hub.
    onChange({
      type: toContentType(params.get("type") ?? undefined),
      pillar: toContentPillar(params.get("pillar") ?? undefined),
      level: toLevelParam(params.get("level") ?? undefined),
    });
  }, [params, onChange]);
  return null;
}

/** The signed-in reader's own tier; null when signed out or not set. */
function useMemberLevel(): RoleLevel | null {
  const [level, setLevel] = useState<RoleLevel | null>(null);
  useEffect(() => {
    let live = true;
    const supabase = createClient();
    void supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return;
      const profile = await getProfile(supabase, user.id).catch(() => null);
      if (live) setLevel(profile?.role_level ?? null);
    });
    return () => {
      live = false;
    };
  }, []);
  return level;
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-border bg-card hover:border-primary focus-visible:ring-ring w-full cursor-pointer appearance-none rounded-chip border py-1 pr-8 pl-3 text-xs leading-4 font-medium transition-colors focus-visible:ring-3 focus-visible:outline-none"
      >
        {children}
      </select>
      <IconChevronDown
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2"
      />
    </div>
  );
}
