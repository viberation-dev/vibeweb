"use client";

import { IconChevronDown, IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import {
  deleteContentAction,
  setContentStatusAction,
  type ContentFormState,
} from "@/app/(site)/admin/content/actions";
import { chipButtonClass, contentCardClass } from "@/components/features/admin/content-styles";
import { DeleteDialog } from "@/components/features/admin/DeleteDialog";
import { pillTab } from "@/components/features/admin/MediaParts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ANNOUNCEMENT_KINDS, announcementKind } from "@/lib/announcement-kind";
import {
  CONTENT_PILLARS,
  CONTENT_TYPES,
  contentHref,
  contentPillarLabel,
  contentTypeLabel,
  type ContentPillar,
  type ContentType,
} from "@/lib/learn";
import { cn } from "@/lib/utils";

export type ContentRow = {
  id: string;
  title: string;
  slug: string;
  type: ContentType;
  pillar: ContentPillar | null;
  status: "draft" | "published";
  /** Announcements only. */
  announcement_kind?: string | null;
};

/** Rows shown before "Show all". */
const FIRST_ROWS = 10;

const STATUSES = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
] as const;

const selectClass =
  "border-input bg-secondary focus-visible:border-ring focus-visible:ring-ring/50 h-9 min-w-0 rounded-chip border px-3 text-xs font-medium outline-none focus-visible:ring-3";

/** What the two lists call things. Both are rows of `content`. */
const LEARN = {
  noun: "article",
  base: "/admin/content",
  search: "Search title, /slug, or pillar...",
  types: CONTENT_TYPES.filter((value) => value !== "announcement").map((value) => ({
    value: value as string,
    label: contentTypeLabel(value),
  })),
  typeOf: (item: ContentRow) => ({ value: item.type as string, label: contentTypeLabel(item.type) }),
  noPillar: null,
};
const ANNOUNCEMENTS = {
  noun: "announcement",
  base: "/admin/announcements",
  search: "Search title, /slug, or release...",
  types: ANNOUNCEMENT_KINDS,
  typeOf: (item: ContentRow) => announcementKind(item.announcement_kind),
  // Most posts are about the product, not one of the Learn pillars.
  noPillar: "Announcement",
};

export function ContentListing({
  items,
  announcements = false,
}: {
  items: ContentRow[];
  /** The list at /admin/announcements, filtered by kind of post. */
  announcements?: boolean;
}) {
  const { noun, base, search, types, typeOf, noPillar } = announcements ? ANNOUNCEMENTS : LEARN;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]["value"]>("all");
  const [type, setType] = useState("all");
  const [pillar, setPillar] = useState<ContentPillar | "all" | "none">("all");
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [deleting, setDeleting] = useState<ContentRow | null>(null);
  const [pending, startTransition] = useTransition();

  const q = query.trim().toLowerCase();
  const matching = items.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      (type === "all" || typeOf(item).value === type) &&
      (pillar === "all" || (item.pillar ?? "none") === pillar) &&
      (!q ||
        [
          item.title,
          contentHref(item.type, item.slug),
          item.pillar ? contentPillarLabel(item.pillar) : "",
          announcements ? typeOf(item).label : "",
        ].some((text) => text.toLowerCase().includes(q))),
  );
  const visible = showAll ? matching : matching.slice(0, FIRST_ROWS);

  function run(action: () => Promise<ContentFormState>, done: string) {
    startTransition(async () => {
      const { error } = await action();
      setMessage(error ? { text: error, error: true } : { text: done, error: false });
    });
  }

  return (
    <section aria-label={`All ${noun}s`} className={cn(contentCardClass, "flex flex-col gap-4")}>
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
            placeholder={search}
            aria-label={`Search ${noun}s`}
            className="h-9 rounded-chip pl-10"
          />
        </div>
        <div className="flex items-center gap-1">
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            aria-label="Filter by type"
            className={selectClass}
          >
            <option value="all">All types</option>
            {types.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={pillar}
            onChange={(event) => setPillar(event.target.value as ContentPillar | "all" | "none")}
            aria-label="Filter by pillar"
            className={selectClass}
          >
            <option value="all">All pillars</option>
            {CONTENT_PILLARS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            {noPillar ? <option value="none">{noPillar}</option> : null}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Status" className="flex flex-wrap gap-1">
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
        <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
          Showing {visible.length} of {matching.length}
        </span>
      </div>

      <p
        role="status"
        className={message ? cn("text-sm", message.error && "text-destructive-ink") : "sr-only"}
      >
        {message?.text}
      </p>

      {visible.length ? (
        <ul className="flex flex-col gap-1">
          {visible.map((item) => {
            const live = item.status === "published";
            return (
              <li
                key={item.id}
                className="bg-secondary/40 hover:border-ring/40 flex flex-col justify-between gap-2 rounded-xl border px-3 py-2 transition-colors sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`${base}/${item.id}`}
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
                  </div>
                  <p className="text-muted-foreground truncate font-mono text-[11px]">
                    {[
                      contentHref(item.type, item.slug),
                      typeOf(item).label,
                      item.pillar ? contentPillarLabel(item.pillar) : noPillar,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  <Link
                    // The public page only ever shows published rows.
                    href={live ? contentHref(item.type, item.slug) : `/admin/content/${item.id}/preview`}
                    prefetch={false}
                    aria-label={`View ${item.title}`}
                    className={chipButtonClass}
                  >
                    View
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`${live ? "Unpublish" : "Publish"} ${item.title}`}
                    onClick={() =>
                      run(
                        () => setContentStatusAction(item.id, live ? "draft" : "published"),
                        `${live ? "Unpublished" : "Published"} "${item.title}".`,
                      )
                    }
                    className={cn(chipButtonClass, "text-muted-foreground")}
                  >
                    {live ? "Unpublish" : "Publish"}
                  </button>
                  <Link
                    href={`${base}/${item.id}`}
                    aria-label={`Edit ${item.title}`}
                    className={cn(chipButtonClass, "text-primary")}
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`Delete ${item.title}`}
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
          {items.length ? "Nothing matches. Clear the search or pick another filter." : "Nothing written yet."}
        </p>
      )}

      {matching.length > FIRST_ROWS ? (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((all) => !all)}
          className={cn(chipButtonClass, "bg-secondary mx-auto px-4")}
        >
          {showAll ? "Show fewer" : `Show all ${matching.length}`}
          <IconChevronDown aria-hidden className={cn(showAll && "rotate-180")} />
        </button>
      ) : null}

      {deleting ? (
        <DeleteDialog
          title={`Delete this ${noun}?`}
          onDelete={() => run(() => deleteContentAction(deleting.id), `Deleted "${deleting.title}".`)}
          onClose={() => setDeleting(null)}
        >
          <span className="text-foreground font-medium break-words">{deleting.title}</span> will be
          deleted for good. This cannot be undone.
          {deleting.status === "published"
            ? " Links to it will stop working. To hide it instead, unpublish it."
            : null}
        </DeleteDialog>
      ) : null}
    </section>
  );
}
