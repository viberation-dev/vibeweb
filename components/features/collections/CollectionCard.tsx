import { IconArrowsLeftRight, IconArrowUpRight } from "@tabler/icons-react";
import Link from "next/link";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { CollectionIcon } from "@/components/features/collections/CollectionIcon";
import { monthLabel } from "@/lib/collections";
import { COMPARE_MAX } from "@/lib/compare";
import { starterSetSlug } from "@/lib/onboarding";
import { countLabel } from "@/lib/plural";
import type { Collection, CollectionEntry } from "@/lib/queries/collections";
import type { Tool } from "@/lib/queries/tools";
import { ROLE_LEVELS } from "@/lib/role-level";

/** Tool names shown on a card before "+3 more". */
const CHIPS = 4;

export function toolsOf(entries: CollectionEntry[]): Tool[] {
  return entries.flatMap((entry) => (entry.kind === "tool" ? [entry.tool] : []));
}

/** The comparison of a stack's first tools, or null with fewer than two. */
export function compareHref(tools: Tool[]): string | null {
  return tools.length < 2
    ? null
    : `/compare?tools=${tools
        .slice(0, COMPARE_MAX)
        .map((tool) => tool.slug)
        .join(",")}`;
}

/** "5 tools · 2 guides · Dec 2026" */
export function collectionMeta(
  collection: Collection,
  entries: CollectionEntry[],
): string {
  const tools = toolsOf(entries).length;
  const guides = entries.length - tools;
  // The three starter sets share one title, so the tier tells them apart.
  const level = ROLE_LEVELS.find(
    ({ value }) => starterSetSlug(value) === collection.slug,
  );
  return [
    level?.label,
    tools ? countLabel(tools, "tool") : null,
    guides ? countLabel(guides, "guide") : null,
    // Non-breaking, so the year never wraps on its own.
    monthLabel(collection.created_at).replace(" ", "\u00a0"),
  ]
    .filter(Boolean)
    .join(" · ");
}

type Props = {
  collection: Collection;
  /** Small label above the title. Defaults to nothing. */
  eyebrow?: string;
  /**
   * What is inside. With it the card shows the tools, Compare and Save;
   * search results leave it out and get the short card.
   */
  entries?: CollectionEntry[];
};

/**
 * One collection, as a card, on /collections and in search results.
 *
 * Not `ResourceCard`: a collection is a container, so its card lists what is
 * inside it, and each tool named there is its own link.
 */
export function CollectionCard({ collection, eyebrow, entries }: Props) {
  const tools = toolsOf(entries ?? []);
  const compare = compareHref(tools);

  return (
    <article className="group bg-card border-border hover:border-primary focus-within:ring-ring relative flex h-full flex-col gap-4 rounded-2xl border p-card-sm transition-colors focus-within:ring-2 md:p-card">
      <div className="flex flex-col gap-3">
        {eyebrow ? (
          <span className="text-muted-foreground text-xs font-bold tracking-widest uppercase">
            {eyebrow}
          </span>
        ) : null}
        <header className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-secondary border-border text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
              <CollectionIcon collection={collection} className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="font-heading text-base leading-snug font-semibold tracking-tight">
                {/* Covers the card via ::after; the controls sit above it. */}
                <Link
                  href={`/collections/${collection.slug}`}
                  className="outline-none after:absolute after:inset-0"
                >
                  {collection.title}
                </Link>
              </h3>
              {entries ? (
                <p className="text-muted-foreground text-xs tabular-nums">
                  {collectionMeta(collection, entries)}
                </p>
              ) : null}
            </div>
          </div>
          {entries ? (
            <div className="relative z-10 -mt-1 -mr-1">
              <BookmarkButton
                targetType="collection"
                targetId={collection.id}
                returnTo="/collections"
                iconOnly
                itemName={collection.title}
              />
            </div>
          ) : null}
        </header>

        {collection.description ? (
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
            {collection.description}
          </p>
        ) : null}

        {tools.length ? (
          <ul className="flex flex-wrap items-center gap-1">
            {tools.slice(0, CHIPS).map((tool) => (
              <li key={tool.id} className="relative z-10">
                <Link
                  href={`/tools/${tool.slug}`}
                  className="bg-secondary text-muted-foreground hover:text-primary focus-visible:ring-ring block rounded-md px-2 py-0.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
            {tools.length > CHIPS ? (
              <li className="text-muted-foreground px-1 text-xs tabular-nums">
                +{tools.length - CHIPS} more
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>

      <footer className="border-border mt-auto flex items-center justify-between gap-3 border-t pt-3">
        {compare ? (
          <Link
            href={compare}
            className="text-muted-foreground hover:text-primary focus-visible:ring-ring relative z-10 inline-flex items-center gap-1 rounded-md py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <IconArrowsLeftRight aria-hidden className="size-4" />
            Compare stack
            <span className="sr-only">: {collection.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {/* Drawn as a button, but the title's link is what a click lands on. */}
        <span
          aria-hidden
          className="border-border bg-secondary group-hover:border-highlight group-hover:bg-highlight group-hover:text-highlight-foreground inline-flex shrink-0 items-center gap-1 rounded-chip border px-3 py-1 text-xs font-medium transition-colors"
        >
          Open stack
          <IconArrowUpRight className="size-3.5" />
        </span>
      </footer>
    </article>
  );
}
