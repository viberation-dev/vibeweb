import { IconArrowsLeftRight, IconStar } from "@tabler/icons-react";
import Link from "next/link";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import {
  collectionMeta,
  compareHref,
  toolsOf,
} from "@/components/features/collections/CollectionCard";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { buttonVariants } from "@/components/ui/button";
import { isFreeToStart } from "@/lib/collections";
import { countLabel } from "@/lib/plural";
import type { Collection, CollectionEntry } from "@/lib/queries/collections";

const CHIPS = 4;

/** The one stack shown large at the top of /collections. */
export function CollectionSpotlight({
  collection,
  entries,
}: {
  collection: Collection;
  entries: CollectionEntry[];
}) {
  const href = `/collections/${collection.slug}`;
  const tools = toolsOf(entries);
  const compare = compareHref(tools);
  const model = tools.find((tool) => tool.category === "models");
  // Counted from each tool's own pricing, so the panel cannot go stale.
  const openSource = tools.filter((t) => t.pricing_tier === "Open source").length;
  const free = tools.filter((t) => isFreeToStart(t.pricing_tier)).length;

  return (
    <section
      aria-labelledby="spotlight"
      className="bg-card border-border grid items-center gap-4 rounded-2xl border p-card-sm md:p-card-lg lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="bg-primary/10 text-primary-ink inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium">
            <IconStar aria-hidden className="size-3.5" />
            Featured stack
          </span>
          <span className="text-muted-foreground tabular-nums">
            {collectionMeta(collection, entries)}
          </span>
          <div className="ml-auto">
            <BookmarkButton
              targetType="collection"
              targetId={collection.id}
              returnTo="/collections"
              iconOnly
              itemName={collection.title}
            />
          </div>
        </div>
        <h2
          id="spotlight"
          className="font-heading text-[1.375rem] leading-tight font-bold tracking-tight text-balance md:text-[2rem]"
        >
          <Link href={href} className="hover:text-primary transition-colors">
            {collection.title}
          </Link>
        </h2>
        {collection.description ? (
          <p className="text-muted-foreground max-w-2xl text-sm text-pretty md:text-base">
            {collection.description}
          </p>
        ) : null}
        <ul className="flex flex-wrap items-center gap-1.5 pt-1">
          {tools.slice(0, CHIPS).map((tool) => (
            <li key={tool.id}>
              <Link
                href={`/tools/${tool.slug}`}
                className="bg-secondary border-border hover:border-primary inline-flex items-center gap-1.5 rounded-chip border px-3 py-1 text-xs font-medium transition-colors"
              >
                <span className="text-primary flex size-4 items-center justify-center rounded-sm has-[img]:bg-white">
                  <ToolIcon tool={tool} className="size-3.5" />
                </span>
                {tool.name}
              </Link>
            </li>
          ))}
          {tools.length > CHIPS ? (
            <li className="bg-secondary text-muted-foreground rounded-chip px-3 py-1 text-xs tabular-nums">
              +{tools.length - CHIPS} more
            </li>
          ) : null}
        </ul>
      </div>

      <div className="bg-secondary border-border flex flex-col gap-3 rounded-xl border p-card-sm">
        <dl className="flex flex-col gap-3 text-[0.8125rem]">
          <Row label="Free to start">
            {free} of {countLabel(tools.length, "tool")}
          </Row>
          {model ? (
            <Row label="Model family">
              <Link
                href={`/tools/${model.slug}`}
                className="text-primary hover:underline"
              >
                {model.name}
              </Link>
            </Row>
          ) : null}
          {openSource ? (
            <Row label="Open source">
              <span className="text-success">
                {countLabel(openSource, "tool")}
              </span>
            </Row>
          ) : null}
        </dl>
        <div className="border-border flex flex-col gap-2 border-t pt-3">
          {compare ? (
            <Link
              href={compare}
              className={buttonVariants({
                variant: "outbound",
                className: "h-10 rounded-chip",
              })}
            >
              Compare stack tools
              <IconArrowsLeftRight aria-hidden />
            </Link>
          ) : null}
          <Link
            href={href}
            className={buttonVariants({
              variant: "outline",
              className: "bg-card rounded-chip text-xs",
            })}
          >
            Open the full stack
          </Link>
        </div>
      </div>
    </section>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-xs font-medium tabular-nums">{children}</dd>
    </div>
  );
}
