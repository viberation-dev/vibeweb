import { IconEdit, IconEye, IconListDetails, IconPlus, IconSpeakerphone } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { EditorShell } from "@/components/features/admin/EditorShell";
import { Stat } from "@/components/features/admin/MediaParts";
import { buttonVariants } from "@/components/ui/button";
import { CONTENT_PILLARS } from "@/lib/learn";
import { countLabel } from "@/lib/plural";

/** The frame around the Learn content list and its editor. */
export function ContentShell({
  tab,
  items,
  children,
}: {
  tab: "listing" | "new" | "edit";
  /** Every article, for the figures. */
  items: readonly { status: string }[];
  children: ReactNode;
}) {
  const published = items.filter((item) => item.status === "published").length;

  return (
    <EditorShell
      title="Learn content"
      blurb="Create, organize, and publish articles, guides, cheatsheets, courses, and announcements across /learn and /blog."
      synced={countLabel(items.length, "article")}
      actions={
        <>
          <Link
            href="/admin/content?type=announcement"
            className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
          >
            <IconSpeakerphone aria-hidden />
            Announcements
          </Link>
          <Link
            href="/learn"
            className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
          >
            <IconEye aria-hidden />
            View learn hub
          </Link>
          <Link href="/admin/content/new" className={buttonVariants({ className: "rounded-chip px-6" })}>
            <IconPlus aria-hidden />
            New article
          </Link>
        </>
      }
      stats={
        <>
          <Stat label="Total entries" value={String(items.length)} note="All formats" />
          <Stat label="Published" value={String(published)} note="Live" noteClassName="text-success" />
          <Stat label="Drafts" value={String(items.length - published)} note="Staff only" />
          <Stat label="Pillars" value={String(CONTENT_PILLARS.length)} note="/learn" />
        </>
      }
      tabs={[
        { label: "Listing", href: "/admin/content", icon: IconListDetails, active: tab === "listing" },
        tab === "edit"
          ? { label: "Edit article", href: "", icon: IconEdit, active: true }
          : { label: "New article", href: "/admin/content/new", icon: IconEdit, active: tab === "new" },
      ]}
    >
      {children}
    </EditorShell>
  );
}
