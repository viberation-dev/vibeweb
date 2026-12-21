import {
  IconArrowsLeftRight,
  IconArrowsSort,
  IconChevronDown,
  IconHash,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";

import { MENU_NAME } from "@/components/features/nav/MenuDismiss";
import { CategoryStrip } from "@/components/features/tools/CategoryStrip";
import type { Tag } from "@/lib/queries/tags";
import { PRICING_FILTERS, type PricingFilter } from "@/lib/tool-facts";
import {
  TOOL_CATEGORIES,
  toolCategoryLabel,
  type ToolCategory,
} from "@/lib/tool-categories";
import {
  DEFAULT_TOOL_SORT,
  TOOL_SORTS,
  toolSortOrder,
  type ToolSort,
} from "@/lib/tool-sorts";
import { parseTags, toggleTag, toolsHref } from "@/lib/tools-url";
import { cn } from "@/lib/utils";

type Props = {
  category?: ToolCategory;
  tag?: string;
  use?: string;
  sort?: ToolSort;
  q?: string;
  pricing?: PricingFilter;
  /** `?saved=1`: only the reader's saved tools. */
  saved?: boolean;
  tags: Tag[];
  /** Use-case tags (`kind = use_case`), the strip's second row. */
  useCases: Tag[];
  /** How many tools the current filters match. */
  total: number;
};

/** A rounded control on the toolbar's right. */
const control =
  "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex cursor-pointer list-none items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors [&::-webkit-details-marker]:hidden";

const chip =
  "rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const chipIdle =
  "border-border bg-secondary text-muted-foreground hover:text-foreground";
const chipActive = "border-primary bg-primary text-primary-foreground";

/**
 * The directory's filter bar (2026-12 listing redesign, after the sample
 * Ali supplied): a scrolling category strip, then a ruled row with the
 * result count and removable active filters on the left, and pricing, tags
 * and sort on the right.
 *
 * Category chips are back here beside the sidebar's list, because the
 * redesign asked for them. Use cases follow as a second row (Ali, 2026-12-15). The sidebar is site navigation, and this is the
 * filter you change while you are on the page.
 *
 * Plain links, no client state: filter state lives entirely in the URL, so
 * it is shareable, back-button-correct and works without JavaScript. Each
 * control keeps the *other* axes intact, and clicking an active one clears
 * it. Nothing carries `page`, so changing a filter resets to page 1.
 */
export function DirectoryFilters({
  category,
  tag,
  use,
  sort,
  q,
  pricing,
  saved,
  tags,
  useCases,
  total,
}: Props) {
  const activeSort = sort ?? DEFAULT_TOOL_SORT;
  const current = { category, tag, use, sort, q, pricing, saved };
  const tagList = parseTags(tag);
  const href = (change: Partial<typeof current>) =>
    toolsHref({ ...current, ...change });

  const strip = [
    { href: href({ category: undefined }), label: "All", active: !category },
    ...TOOL_CATEGORIES.map((c) => ({
      href: href({ category: c.value }),
      label: c.label,
      active: category === c.value,
    })),
  ];

  const useStrip = [
    { href: href({ use: undefined }), label: "All", active: !use },
    ...useCases.map((u) => ({
      href: href({ use: u.slug }),
      label: u.name,
      active: use === u.slug,
    })),
  ];

  const useName = useCases.find((u) => u.slug === use)?.name ?? use;
  const pricingLabel = PRICING_FILTERS.find((p) => p.value === pricing)?.label;
  const active = [
    saved && {
      key: "saved",
      label: "Saved only",
      href: href({ saved: undefined }),
    },
    q && { key: "q", label: `“${q}”`, href: href({ q: undefined }) },
    use && { key: "use", label: useName, href: href({ use: undefined }) },
    ...tagList.map((slug) => ({
      key: `tag-${slug}`,
      label: `#${slug}`,
      href: href({ tag: toggleTag(tag, slug) }),
    })),
    pricingLabel && {
      key: "pricing",
      label: pricingLabel,
      href: href({ pricing: undefined }),
    },
  ].filter((f): f is { key: string; label: string; href: string } => !!f);

  const chipLink = (t: Tag, axis: "tag" | "use", label: string) => {
    // Tags stack (any number at once); a use case is one at a time.
    const on =
      axis === "tag" ? tagList.includes(t.slug) : current.use === t.slug;
    return (
      <Link
        key={t.id}
        href={
          axis === "tag"
            ? href({ tag: toggleTag(tag, t.slug) })
            : href({ use: on ? undefined : t.slug })
        }
        aria-current={on ? "page" : undefined}
        className={cn(chip, on ? chipActive : chipIdle)}
      >
        {label}
      </Link>
    );
  };

  return (
    <section aria-label="Directory filters" className="flex flex-col gap-3">
      <CategoryStrip items={strip} title="Category" />
      {/*
        Use cases get their own row: they cut across categories (a landing
        page touches app builders, hosting and templates), so they filter on
        top of the category rather than replacing it.
      */}
      {useCases.length ? (
        <CategoryStrip items={useStrip} title="Use case" noun="use cases" />
      ) : null}

      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-muted-foreground text-sm tabular-nums">
            Showing{" "}
            <strong className="text-foreground font-semibold">{total}</strong>{" "}
            {total === 1 ? "tool" : "tools"} in{" "}
            {category ? toolCategoryLabel(category) : "all categories"}
          </p>

          {active.length ? (
            <ul className="flex flex-wrap items-center gap-1">
              {active.map((f) => (
                <li key={f.key}>
                  <Link
                    href={f.href}
                    className="bg-primary/10 text-primary hover:bg-primary/15 inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-medium"
                  >
                    {f.label}
                    <IconX aria-hidden className="size-3.5" />
                    <span className="sr-only">Remove filter</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          {active.length ? (
            <Link
              href={toolsHref({ category, sort })}
              className="text-primary text-xs font-medium hover:underline"
            >
              Clear filters
            </Link>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/*
            Pricing reads `pricing_tier`, set on every row, rather than the
            `free-tier` tag that covered 7 of 10 Freemium tools (VIB-88, VIB-93).
          */}
          <div
            role="group"
            aria-label="Filter by pricing"
            className="border-border bg-secondary inline-flex items-center rounded-full border p-0.5"
          >
            {[{ value: undefined, label: "All" }, ...PRICING_FILTERS].map(
              (option) => {
                const on = pricing === option.value;
                return (
                  <Link
                    key={option.label}
                    href={href({ pricing: option.value })}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors",
                      on
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </Link>
                );
              },
            )}
          </div>

          {/*
            Native <details>: no JavaScript, and each option stays a real link.
          */}
          {tags.length ? (
            <details name={MENU_NAME} className="relative">
              <summary className={control}>
                <IconHash aria-hidden className="size-3.5" />
                Tags
                {tagList.length ? (
                  <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[0.6875rem] tabular-nums">
                    {tagList.length}
                  </span>
                ) : null}
              </summary>
              <div className="bg-card border-border absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-3rem)] rounded-2xl border p-4 shadow-md">
                <p className="font-heading text-sm font-semibold">
                  Filter by tag
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Pick several to see tools that have all of them.
                </p>
                <div className="mt-2 flex max-h-64 flex-wrap gap-1 overflow-y-auto">
                  {tags.map((t) => chipLink(t, "tag", `#${t.slug}`))}
                </div>
              </div>
            </details>
          ) : null}

          <details name={MENU_NAME} className="relative">
            <summary className={control}>
              <IconArrowsSort aria-hidden className="size-3.5" />
              <span className="text-foreground">
                {toolSortOrder(activeSort).label}
              </span>
              <IconChevronDown aria-hidden className="size-3.5" />
            </summary>
            <ul className="bg-card border-border absolute right-0 z-20 mt-2 w-44 rounded-xl border p-1 shadow-md">
              {TOOL_SORTS.map(({ value, label }) => (
                <li key={value}>
                  <Link
                    // The default sort omits ?sort= so plain /tools stays canonical.
                    href={href({
                      sort: value === DEFAULT_TOOL_SORT ? undefined : value,
                    })}
                    aria-current={activeSort === value ? "page" : undefined}
                    className={cn(
                      "hover:bg-secondary block rounded-lg px-2 py-1 text-sm",
                      activeSort === value && "font-medium",
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>

          <Link href="/compare" className={control}>
            <IconArrowsLeftRight aria-hidden className="size-3.5" />
            Compare matrix
          </Link>
        </div>
      </div>
    </section>
  );
}
