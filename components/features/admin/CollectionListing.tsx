"use client";

import { IconSearch, IconStack2 } from "@tabler/icons-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import {
  deleteCollectionAction,
  setCollectionStatusAction,
  type CollectionFormState,
} from "@/app/(site)/admin/collections/actions";
import { chipButtonClass, contentCardClass } from "@/components/features/admin/content-styles";
import { DeleteDialog } from "@/components/features/admin/DeleteDialog";
import { pillTab } from "@/components/features/admin/MediaParts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { COLLECTION_CATEGORIES, matchesCollection } from "@/lib/collections";
import { countLabel } from "@/lib/plural";
import { cn } from "@/lib/utils";

export type CollectionRow = {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  status: "draft" | "published";
  spotlight: boolean;
  cover: string | null;
  /** Tool names, in curator order. */
  tools: string[];
};

const STATUSES = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
] as const;

const categoryLabel = (value: string | null) =>
  COLLECTION_CATEGORIES.find((category) => category.value === value)?.label ?? "No category";

export function CollectionListing({ items }: { items: CollectionRow[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const [status, setStatus] = useState<(typeof STATUSES)[number]["value"]>("all");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [deleting, setDeleting] = useState<CollectionRow | null>(null);
  const [pending, startTransition] = useTransition();

  const visible = items.filter((item) =>
    (status === "all" || item.status === status) &&
    matchesCollection(
      { category: item.category, text: [item.title, item.slug, ...item.tools].join(" ") },
      { category, query },
    ),
  );

  function run(action: () => Promise<CollectionFormState>, done: string) {
    startTransition(async () => {
      const { error } = await action();
      setMessage(error ? { text: error, error: true } : { text: done, error: false });
    });
  }

  return (
    <section aria-label="Collections" className={cn(contentCardClass, "flex flex-col gap-4")}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <IconSearch
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search stack title, slug, or tool..."
            aria-label="Search collections"
            className="h-9 rounded-chip pl-10"
          />
        </div>
        <span aria-live="polite" className="text-muted-foreground text-xs font-medium tabular-nums">
          Showing {visible.length} of {items.length}
        </span>
      </div>

      <div role="group" aria-label="Collection status" className="flex flex-wrap gap-1">
        {STATUSES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
            className={cn(pillTab(status === value), "border")}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Category" className="flex flex-wrap gap-1">
        {[{ value: null, label: "All categories" }, ...COLLECTION_CATEGORIES].map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
            className={cn(pillTab(category === value), "border")}
          >
            {label}
          </button>
        ))}
      </div>

      <p
        role="status"
        className={message ? cn("text-sm", message.error && "text-destructive-ink") : "sr-only"}
      >
        {message?.text}
      </p>

      {visible.length ? (
        <ul className="flex flex-col gap-2">
          {visible.map((item) => {
            const live = item.status === "published";
            // The three starter sets share a title; the slug tells them apart.
            const name = `${item.title} (${item.slug})`;
            return (
            <li
              key={item.id}
              className={cn(
                "flex flex-col justify-between gap-2 rounded-xl border px-3 py-2 transition-colors sm:flex-row sm:items-center",
                item.spotlight ? "border-primary bg-primary/5" : "bg-secondary/40 hover:border-ring/40",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="bg-muted flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
                  {item.cover ? (
                    // Already compressed; next/image would only re-encode it.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.cover} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <IconStack2 aria-hidden className="text-primary size-[18px]" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/admin/collections/${item.id}`}
                      className="font-heading font-semibold hover:underline"
                    >
                      {item.title}
                    </Link>
                    <Badge
                      variant="secondary"
                      className={live ? "bg-success/15 text-success-ink" : "text-muted-foreground"}
                    >
                      {live ? "Published" : "Draft"}
                    </Badge>
                    {item.spotlight ? (
                      <Badge variant="secondary" className="bg-primary/10 text-primary-ink">
                        Featured
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground truncate font-mono text-[11px]">
                    /collections/{item.slug} · {categoryLabel(item.category)} ·{" "}
                    {countLabel(item.tools.length, "tool")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                <Link
                  // The public page only ever shows published rows.
                  href={live ? `/collections/${item.slug}` : `/admin/collections/${item.id}/preview`}
                  prefetch={false}
                  aria-label={`View ${name}`}
                  className={chipButtonClass}
                >
                  View
                </Link>
                <button
                  type="button"
                  disabled={pending}
                  aria-label={`${live ? "Unpublish" : "Publish"} ${name}`}
                  onClick={() =>
                    run(
                      () => setCollectionStatusAction(item.id, live ? "draft" : "published"),
                      `${live ? "Unpublished" : "Published"} "${item.title}".${
                        item.spotlight ? " It is no longer the featured spotlight." : ""
                      }`,
                    )
                  }
                  className={cn(chipButtonClass, "text-muted-foreground")}
                >
                  {live ? "Unpublish" : "Publish"}
                </button>
                <Link
                  href={`/admin/collections/${item.id}`}
                  aria-label={`Edit ${name}`}
                  className={cn(chipButtonClass, "text-primary")}
                >
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={pending}
                  aria-label={`Delete ${name}`}
                  onClick={() => setDeleting(item)}
                  className={cn(chipButtonClass, "text-destructive-ink hover:border-destructive")}
                >
                  Delete
                </button>
              </div>
            </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {items.length ? "Nothing matches. Clear the search or pick another filter." : "No collections yet."}
        </p>
      )}

      {deleting ? (
        <DeleteDialog
          title="Delete this collection?"
          onDelete={() => run(() => deleteCollectionAction(deleting.id), `Deleted "${deleting.title}".`)}
          onClose={() => setDeleting(null)}
        >
          <span className="text-foreground font-medium break-words">{deleting.title}</span>{" "}
          (/collections/{deleting.slug}) will be deleted for good. This cannot be undone. The tools in
          it stay in the directory.
          {deleting.status === "published"
            ? " Links to it will stop working. To hide it instead, unpublish it."
            : null}
        </DeleteDialog>
      ) : null}
    </section>
  );
}
