import { IconEdit, IconEye, IconListDetails, IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { CollectionRow } from "@/components/features/admin/CollectionListing";
import { EditorShell } from "@/components/features/admin/EditorShell";
import { Stat } from "@/components/features/admin/MediaParts";
import { buttonVariants } from "@/components/ui/button";
import { countLabel } from "@/lib/plural";

/** The frame around the collections list and its editor. */
export function CollectionShell({
  tab,
  items,
  children,
}: {
  tab: "listing" | "new" | "edit";
  /** Every collection, for the figures. */
  items: readonly CollectionRow[];
  children: ReactNode;
}) {
  const spotlight = items.filter((item) => item.spotlight).length;
  const covers = items.filter((item) => item.cover).length;
  const drafts = items.filter((item) => item.status === "draft").length;
  const tools = items.reduce((sum, item) => sum + item.tools.length, 0);

  return (
    <EditorShell
      title="Collections"
      blurb="Curate opinionated tool stacks, assign cover artwork from the media library, and set the featured spotlight on /collections."
      synced={countLabel(items.length, "curated stack")}
      actions={
        <>
          <Link
            href="/collections"
            className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
          >
            <IconEye aria-hidden />
            View collections
          </Link>
          <Link href="/admin/collections/new" className={buttonVariants({ className: "rounded-chip px-6" })}>
            <IconPlus aria-hidden />
            New collection
          </Link>
        </>
      }
      stats={
        <>
          <Stat label="Total collections" value={String(items.length)} note={drafts ? countLabel(drafts, "draft") : "All live"} />
          <Stat label="Featured stack" value={String(spotlight)} note="Spotlight" noteClassName="text-success" />
          <Stat label="Paired tools" value={String(tools)} note="Across stacks" />
          <Stat
            label="Cover artwork"
            value={String(covers)}
            note={`${items.length ? Math.round((covers / items.length) * 100) : 0}% assigned`}
            noteClassName={covers === items.length ? "text-success" : undefined}
          />
        </>
      }
      tabs={[
        { label: "Listing", href: "/admin/collections", icon: IconListDetails, active: tab === "listing" },
        tab === "edit"
          ? { label: "Edit collection", href: "", icon: IconEdit, active: true }
          : { label: "New collection", href: "/admin/collections/new", icon: IconEdit, active: tab === "new" },
      ]}
    >
      {children}
    </EditorShell>
  );
}
