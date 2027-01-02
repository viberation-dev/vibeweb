import { IconBook2, IconEdit, IconListDetails, IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { EditorShell } from "@/components/features/admin/EditorShell";
import { Stat } from "@/components/features/admin/MediaParts";
import { buttonVariants } from "@/components/ui/button";
import { countLabel } from "@/lib/plural";

/** The frame around the announcements list and its editor. */
export function AnnouncementShell({
  tab,
  items,
  children,
}: {
  tab: "listing" | "new" | "edit";
  /** Every announcement, for the figures. */
  items: readonly { status: string }[];
  children: ReactNode;
}) {
  const published = items.filter((item) => item.status === "published").length;

  return (
    <EditorShell
      title="Announcements & release notes"
      blurb="Draft and publish release notes, changelogs, and blog posts to /blog."
      synced={countLabel(items.length, "announcement")}
      actions={
        <>
          <Link
            href="/admin/content"
            className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
          >
            <IconBook2 aria-hidden />
            Learn content
          </Link>
          <Link href="/admin/announcements/new" className={buttonVariants({ className: "rounded-chip px-6" })}>
            <IconPlus aria-hidden />
            New announcement
          </Link>
        </>
      }
      stats={
        <>
          <Stat label="Total posts" value={String(items.length)} note="All types" />
          <Stat label="Published" value={String(published)} note="Live" noteClassName="text-success" />
          <Stat label="Drafts" value={String(items.length - published)} note="Staff only" />
          <Stat label="Destination" value="/blog" note="& What's new" />
        </>
      }
      tabs={[
        { label: "Listing", href: "/admin/announcements", icon: IconListDetails, active: tab === "listing" },
        tab === "edit"
          ? { label: "Edit announcement", href: "", icon: IconEdit, active: true }
          : { label: "New announcement", href: "/admin/announcements/new", icon: IconEdit, active: tab === "new" },
      ]}
    >
      {children}
    </EditorShell>
  );
}
