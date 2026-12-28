import {
  IconArrowsLeftRight,
  IconArrowsSort,
  IconChevronDown,
  IconHash,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";

import { MENU_NAME } from "@/components/features/nav/MenuDismiss";
import {
  FilterDimension,
  type FilterOption,
} from "@/components/features/tools/FilterDimension";
import { FilterDisplaySettings } from "@/components/features/tools/FilterDisplaySettings";
import { KeepFilterFocus } from "@/components/features/tools/KeepFilterFocus";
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
  /** Use-case tags (`kind = use_case`), the switch's other side. */
  useCases: Tag[];
  /** Tools per category value and use-case slug, for the menu. */
  counts: {
    total: number;
    categories: Record<string, number>;
    useCases: Record<string, number>;
  };
  /** How many tools the current filters match. */
  total: number;
};

/** A rounded control on the toolbar's right. */
const control =
  "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex cursor-pointer list-none items-center gap-1 rounded-chip border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors [&::-webkit-details-marker]:hidden";

const chip =
  "rounded-chip border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const chipIdle =
  "border-border bg-secondary text-muted-foreground hover:text-foreground";
const chipActive = "border-primary bg-primary text-primary-foreground";

/**
 * The directory's filter bar (2026-12, after Ali's refined sample). A switch
 * picks Category or Use case, and one dropdown (or a set of chips, set from
 * the gear) lists that dimension's options. Pricing, tags and sort sit beside
 * it; the result count and removable filters below.
 *
 * Category and use case are one or the other: picking one drops the other. A
 * URL carrying both still works, and each shows as its own removable chip.
 *
 * Filter state lives entirely in the URL, so it is shareable and
 * back-button-correct. Nothing carries `page`, so changing a filter resets
 * to page 1.
 *
 * One flex row placed with `order`: on a phone the gear moves up beside the
 * switch, the dropdown and pricing take full rows, and Compare joins the end.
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
  counts,
  total,
}: Props) {
  const activeSort = sort ?? DEFAULT_TOOL_SORT;
  const current = { category, tag, use, sort, q, pricing, saved };
  const tagList = parseTags(tag);
  const href = (change: Partial<typeof current>) =>
    toolsHref({ ...current, ...change });

  const clearDimension = { category: undefined, use: undefined };
  const options: Record<"category" | "use", FilterOption[]> = {
    category: [
      {
        href: href(clearDimension),
        label: "All categories",
        active: !category,
        count: counts.total,
      },
      ...TOOL_CATEGORIES.map((c) => ({
        href: href({ category: c.value, use: undefined }),
        label: c.label,
        active: category === c.value,
        count: counts.categories[c.value] ?? 0,
      })),
    ],
    use: [
      {
        href: href(clearDimension),
        label: "All use cases",
        active: !use,
        count: counts.total,
      },
      ...useCases.map((u) => ({
        href: href({ use: u.slug, category: undefined }),
        label: u.name,
        active: use === u.slug,
        count: counts.useCases[u.slug] ?? 0,
      })),
    ],
  };

  const useName = useCases.find((u) => u.slug === use)?.name ?? use;
  const pricingLabel = PRICING_FILTERS.find((p) => p.value === pricing)?.label;
  const active = [
    saved && {
      key: "saved",
      label: "Saved only",
      href: href({ saved: undefined }),
    },
    category && {
      key: "category",
      label: toolCategoryLabel(category),
      href: href({ category: undefined }),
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
        data-keep-focus={`${axis}-${t.slug}`}
        aria-current={on ? "page" : undefined}
        className={cn(chip, on ? chipActive : chipIdle)}
      >
        {label}
      </Link>
    );
  };

  return (
    <section
      aria-label="Directory filters"
      tabIndex={-1}
      data-keep-focus="filter-bar"
      className="border-border bg-secondary/40 flex flex-col gap-3 rounded-2xl border p-3 md:px-4"
    >
      <KeepFilterFocus key={href({})} />
      <div className="flex flex-wrap items-center gap-2">
        <FilterDimension
          options={options}
          active={use ? "use" : category ? "category" : undefined}
          clearHref={href(clearDimension)}
        />

        {/*
            Pricing reads `pricing_tier`, set on every row, rather than the
            `free-tier` tag that covered 7 of 10 Freemium tools (VIB-88, VIB-93).
          */}
        <div
          role="group"
          aria-label="Filter by pricing"
          className="border-border bg-card order-4 flex w-full items-center rounded-chip border p-0.5 md:order-3 md:ml-auto md:w-auto"
        >
          {[{ value: undefined, label: "All" }, ...PRICING_FILTERS].map(
            (option) => {
              const on = pricing === option.value;
              return (
                <Link
                  key={option.label}
                  href={href({ pricing: option.value })}
                  data-keep-focus={`pricing-${option.label}`}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex-auto rounded-chip px-2 py-1 text-center text-xs font-medium whitespace-nowrap transition-colors md:px-3",
                    on
                      ? "bg-secondary text-foreground"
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
          <details name={MENU_NAME} className="relative order-5 md:order-4">
            <summary className={control}>
              <IconHash aria-hidden className="size-3.5" />
              Tags
              {tagList.length ? (
                <span className="bg-primary text-primary-foreground rounded-chip px-1.5 text-[0.6875rem] tabular-nums">
                  {tagList.length}
                </span>
              ) : null}
            </summary>
            <div className="bg-card border-border absolute left-0 z-20 mt-2 w-80 max-w-[calc(100vw-5rem)] md:right-0 md:left-auto rounded-2xl border p-4 shadow-md">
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

        <details name={MENU_NAME} className="relative order-5">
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
                  data-keep-focus={`sort-${value}`}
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

        <FilterDisplaySettings className="order-2 ml-auto md:order-6 md:ml-0" />

        <Link
          href="/compare"
          className="border-border bg-primary/10 text-primary-ink order-6 ml-auto inline-flex items-center gap-1 rounded-chip border px-3 py-1 text-xs font-medium md:hidden"
        >
          <IconArrowsLeftRight aria-hidden className="size-3.5" />
          Compare
        </Link>
      </div>

      <div className="border-border flex flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3">
        <p className="text-muted-foreground text-sm tabular-nums">
          Showing{" "}
          <strong className="text-foreground font-semibold">{total}</strong>{" "}
          {total === 1 ? "tool" : "tools"} in{" "}
          <span className="text-foreground text-xs font-medium">
            {category
              ? toolCategoryLabel(category)
              : use
                ? useName
                : "all categories"}
          </span>
        </p>

        {active.length ? (
          <ul className="flex flex-wrap items-center gap-1">
            {active.map((f) => (
              <li key={f.key}>
                <Link
                  href={f.href}
                  data-keep-focus={`remove-${f.key}`}
                  className="bg-primary/10 text-primary-ink hover:bg-primary/15 inline-flex items-center gap-1 rounded-chip px-3 py-0.5 text-xs font-medium"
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
            href={toolsHref({ sort })}
            data-keep-focus="clear"
            className="text-primary text-xs font-medium hover:underline"
          >
            Clear filters
          </Link>
        ) : null}
      </div>
    </section>
  );
}
