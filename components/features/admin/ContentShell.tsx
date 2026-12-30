import {
  IconArrowLeft,
  IconCircleCheck,
  IconEdit,
  IconEye,
  IconListDetails,
  IconPlus,
  IconSpeakerphone,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Stat } from "@/components/features/admin/MediaParts";
import { buttonVariants } from "@/components/ui/button";
import { CONTENT_PILLARS } from "@/lib/learn";
import { countLabel } from "@/lib/plural";
import { cn } from "@/lib/utils";

/**
 * The frame around the Learn content list and its editor. The tabs are real
 * routes, like the settings areas, so an open article has its own address.
 */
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
  const tabs = [
    { label: "Listing", href: "/admin/content", icon: IconListDetails, active: tab === "listing" },
    tab === "edit"
      ? { label: "Edit article", href: "", icon: IconEdit, active: true }
      : { label: "New article", href: "/admin/content/new", icon: IconEdit, active: tab === "new" },
  ];

  return (
    <main>
      <div className="bg-secondary/60 border-b">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-[clamp(1.25rem,4vw,2.5rem)] py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium"
            >
              <IconArrowLeft aria-hidden className="size-4" />
              Back to dashboard
            </Link>
            <span className="bg-card text-muted-foreground inline-flex items-center gap-1.5 rounded-chip border px-3 py-1 text-xs font-medium">
              <IconCircleCheck aria-hidden className="text-success size-4" />
              {countLabel(items.length, "article")} synced
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-3xl font-bold tracking-[-0.04em] md:text-[2.5rem] md:leading-tight">
                Learn content
              </h1>
              <p className="text-muted-foreground mt-1 max-w-2xl text-pretty">
                Create, organize, and publish articles, guides, cheatsheets, courses, and
                announcements across /learn and /blog.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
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
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Total entries" value={String(items.length)} note="All formats" />
            <Stat label="Published" value={String(published)} note="Live" noteClassName="text-success" />
            <Stat label="Drafts" value={String(items.length - published)} note="Staff only" />
            <Stat label="Pillars" value={String(CONTENT_PILLARS.length)} note="/learn" />
          </dl>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-[clamp(1.25rem,4vw,2.5rem)] pt-6 pb-24">
        <nav
          aria-label="Learn content sections"
          className="bg-secondary inline-flex w-fit gap-1 rounded-chip border p-1"
        >
          {tabs.map(({ label, href, icon: TabIcon, active }) => {
            const className = cn(
              "inline-flex items-center gap-1.5 rounded-chip px-4 py-1.5 text-sm font-medium transition-colors [&_svg]:size-[17px]",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            );
            // The article being edited is this page, so its tab links nowhere.
            return href ? (
              <Link key={label} href={href} aria-current={active ? "page" : undefined} className={className}>
                <TabIcon aria-hidden />
                {label}
              </Link>
            ) : (
              <span key={label} aria-current="page" className={className}>
                <TabIcon aria-hidden />
                {label}
              </span>
            );
          })}
        </nav>
        {children}
      </div>
    </main>
  );
}
