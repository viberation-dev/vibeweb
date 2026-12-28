"use client";

import { IconSearch, IconStackPop } from "@tabler/icons-react";
import { useRef, useState, type ReactNode } from "react";

import { choiceClass } from "@/components/features/resource/pill";
import { Button } from "@/components/ui/button";
import { COLLECTION_CATEGORIES, matchesCollection } from "@/lib/collections";
import { countLabel } from "@/lib/plural";

export type BrowserItem = {
  id: string;
  category: string | null;
  /** Title, description and everything inside: what the search box reads. */
  text: string;
  card: ReactNode;
};

/**
 * The /collections search box, category chips and grid.
 *
 * Client state, not the URL: every collection is already on the page, so
 * filtering is instant and the page stays one cached copy. The cards come in
 * rendered by the server.
 */
export function CollectionsBrowser({
  items,
  spotlight,
  spotlightId,
}: {
  items: BrowserItem[];
  spotlight: ReactNode;
  /** Left out of the unfiltered grid, since the spotlight already shows it. */
  spotlightId?: string;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const all = useRef<HTMLButtonElement>(null);

  const filtering = Boolean(category || query.trim());
  const found = items.filter((item) =>
    matchesCollection(item, { category, query }),
  );
  const grid = filtering
    ? found
    : found.filter((item) => item.id !== spotlightId);
  const categories = COLLECTION_CATEGORIES.filter(({ value }) =>
    items.some((item) => item.category === value),
  );

  return (
    <>
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end md:gap-6">
        <div className="flex max-w-xl flex-col gap-1">
          <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
            Curated AI stacks &amp; collections
          </h1>
          <p className="text-muted-foreground text-sm text-pretty md:text-base">
            Tools and guides picked to work together, from a first project to
            terminal coding agents.
          </p>
        </div>
        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="w-full shrink-0 md:w-72 lg:w-96"
        >
          <label htmlFor="filter-collections" className="sr-only">
            Search collections
          </label>
          <div className="bg-card border-border focus-within:border-primary focus-within:ring-primary/15 flex items-center gap-2 rounded-full border px-3 py-2 transition-colors focus-within:ring-2">
            <IconSearch
              aria-hidden
              className="text-muted-foreground size-4.5 shrink-0"
            />
            <input
              id="filter-collections"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter stacks by workflow or tool…"
              autoComplete="off"
              className="placeholder:text-muted-foreground w-full bg-transparent text-base outline-none md:text-sm"
            />
          </div>
        </form>
      </section>

      <section
        aria-label="Filter collections"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        {categories.length ? (
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            <button
              ref={all}
              type="button"
              aria-pressed={!category}
              onClick={() => setCategory(null)}
              className={choiceClass(!category)}
            >
              All collections
            </button>
            {categories.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
                className={choiceClass(category === value)}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
        <p
          aria-live="polite"
          className="text-muted-foreground text-xs font-medium tabular-nums"
        >
          {countLabel(found.length, "collection")}
        </p>
      </section>

      {filtering ? null : spotlight}

      {grid.length ? (
        <section aria-labelledby="all-collections">
          <h2 id="all-collections" className="sr-only">
            {filtering ? "Matching collections" : "All collections"}
          </h2>
          <ul className="grid gap-gutter-sm md:grid-cols-2 md:gap-gutter-xl lg:grid-cols-3">
            {grid.map((item) => (
              <li key={item.id}>{item.card}</li>
            ))}
          </ul>
        </section>
      ) : filtering ? (
        <div className="bg-card border-border flex flex-col items-center gap-3 rounded-2xl border p-8 text-center">
          <IconStackPop aria-hidden className="text-muted-foreground size-8" />
          <h2 className="font-heading text-lg font-semibold">
            No collections match that filter
          </h2>
          <p className="text-muted-foreground text-sm">
            Try a different word, or go back to all collections.
          </p>
          <Button
            className="rounded-chip px-5"
            onClick={() => {
              // This button goes, so its focus moves to the filter it chose.
              all.current?.focus({ preventScroll: true });
              setCategory(null);
              setQuery("");
            }}
          >
            Show all collections
          </Button>
        </div>
      ) : null}
    </>
  );
}
