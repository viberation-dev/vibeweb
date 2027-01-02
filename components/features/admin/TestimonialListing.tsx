"use client";

import { IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { chipButtonClass, contentCardClass } from "@/components/features/admin/content-styles";
import { pillTab } from "@/components/features/admin/MediaParts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { Testimonial } from "@/lib/queries/testimonials";
import { HOMEPAGE_SLOTS, initialsFrom } from "@/lib/testimonials";
import { cn } from "@/lib/utils";

export type TestimonialRow = Pick<
  Testimonial,
  | "id"
  | "quote"
  | "author_name"
  | "location"
  | "initials"
  | "speaking_as"
  | "source_url"
  | "consent_at"
  | "published"
  | "sort_order"
>;

const FILTERS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "staff", label: "Staff-only" },
] as const;

export function Initials({ name, initials, className }: { name: string; initials: string | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-primary/10 text-primary-ink inline-flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-[11px]",
        className,
      )}
    >
      {initialsFrom(name, initials)}
    </span>
  );
}

export function VisibilityBadge({ published }: { published: boolean }) {
  return (
    <Badge
      variant="secondary"
      className={published ? "bg-success/15 text-success-ink" : "text-muted-foreground"}
    >
      {published ? "Published" : "Staff-only"}
    </Badge>
  );
}

/** `items` come in homepage order: lowest order first, then oldest. */
export function TestimonialListing({ items }: { items: TestimonialRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");

  const live = items.filter((item) => item.published).slice(0, HOMEPAGE_SLOTS);
  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      (filter === "all" || item.published === (filter === "published")) &&
      (!q ||
        [item.quote, item.author_name, item.location, item.source_url].some((text) =>
          text?.toLowerCase().includes(q),
        )),
  );

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="live-heading" className={cn(contentCardClass, "flex flex-col gap-4")}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="live-heading" className="font-heading text-lg font-semibold">
              Live on homepage (first {HOMEPAGE_SLOTS} published)
            </h2>
            <p className="text-muted-foreground text-sm">
              Sorted by lowest Order number. The homepage adds the quote marks automatically.
            </p>
          </div>
          <Badge variant="secondary" className={cn("shrink-0", live.length && "bg-success/15 text-success-ink")}>
            {live.length} active
          </Badge>
        </div>
        {live.length ? (
          <ul className="grid gap-3 md:grid-cols-3">
            {live.map((item) => (
              <li
                key={item.id}
                className="bg-secondary/60 flex min-w-0 flex-col justify-between gap-3 rounded-xl border p-3"
              >
                <p className="line-clamp-6 text-sm text-pretty break-words">&ldquo;{item.quote}&rdquo;</p>
                <div className="flex items-center gap-2">
                  <Initials name={item.author_name} initials={item.initials} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{item.author_name}</p>
                    <p className="text-muted-foreground truncate font-mono text-[11px]">
                      {[item.location ?? item.speaking_as, `#${item.sort_order}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Nothing published yet, so the homepage and the tools page leave the quotes out.
          </p>
        )}
      </section>

      <section aria-label="All testimonials" className={cn(contentCardClass, "flex flex-col gap-4")}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch
              aria-hidden
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search quote, name, location, or source..."
              aria-label="Search testimonials"
              className="h-10 rounded-chip pl-10"
            />
          </div>
          <div role="group" aria-label="Visibility" className="flex shrink-0 gap-1">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={cn(pillTab(filter === value), "border")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-muted-foreground flex items-center justify-between gap-2">
          <span role="status" className="font-mono text-[11px] tabular-nums">
            Showing {visible.length} of {items.length} quotes
          </span>
          <span className="text-sm">Ordered by display priority</span>
        </div>

        {visible.length ? (
          <ul className="flex flex-col gap-2">
            {visible.map((item) => (
              <li
                key={item.id}
                className="bg-secondary/40 hover:border-ring/40 flex flex-col justify-between gap-3 rounded-xl border p-3 transition-colors sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Initials name={item.author_name} initials={item.initials} className="mt-0.5 size-9 text-xs" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-semibold break-words">{item.author_name}</h3>
                      <VisibilityBadge published={item.published} />
                      <span className="text-muted-foreground font-mono text-[11px]">Order #{item.sort_order}</span>
                    </div>
                    <p className="line-clamp-2 text-sm break-words">&ldquo;{item.quote}&rdquo;</p>
                    <p className="text-muted-foreground font-mono text-[11px]">
                      {[
                        item.location ?? "No location",
                        item.speaking_as,
                        `Consent ${item.consent_at.slice(0, 10)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/admin/testimonials/${item.id}`}
                  aria-label={`Edit ${item.author_name}'s testimonial`}
                  className={cn(chipButtonClass, "text-primary shrink-0 self-start px-4 sm:self-auto")}
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground py-10 text-center text-sm">
            {items.length ? "Nothing matches. Clear the search or pick another filter." : "No testimonials yet."}
          </p>
        )}
      </section>
    </div>
  );
}
