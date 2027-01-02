import {
  IconArrowLeft,
  IconClipboardList,
  IconEdit,
  IconListDetails,
  IconPlus,
  IconStack2,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Stat } from "@/components/features/admin/MediaParts";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { moderationHref, type ModerationItem, type ModerationStatus } from "@/lib/moderation";
import { countLabel, formatCount } from "@/lib/plural";
import { cn } from "@/lib/utils";

/** The frame around the moderation list and the inspector. */
export function ModerationShell({
  items,
  open,
  children,
}: {
  items: readonly ModerationItem[];
  /** The item in the inspector, or nothing on the listing. */
  open?: ModerationItem;
  children: ReactNode;
}) {
  const waiting = items.filter((item) => item.status === "pending").length;
  const queue = (kind: ModerationItem["kind"]) => items.filter((item) => item.kind === kind);
  const hiddenComments = queue("comment").filter((item) => item.status === "hidden").length;
  const liveQuotes = queue("testimonial").filter((item) => item.status === "approved").length;
  // On the listing the second tab opens whatever is first in line.
  const inspect = open ?? items[0];

  const tabs = [
    { label: "Listing", href: "/admin/moderation", icon: IconListDetails, active: !open },
    {
      label: "Inspector Studio",
      href: inspect && moderationHref(inspect),
      icon: IconEdit,
      active: Boolean(open),
    },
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
              <IconClipboardList aria-hidden className="text-primary size-4" />
              {countLabel(waiting, "item")} awaiting review
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-3xl font-bold tracking-[-0.04em] md:text-[2.5rem] md:leading-tight">
                Moderation
              </h1>
              <p className="text-muted-foreground mt-1 max-w-2xl text-pretty">
                Review community submissions, hide or restore reader comments, and curate real
                testimonials for the homepage.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href="/admin/tools"
                className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
              >
                <IconStack2 aria-hidden />
                Manage tools
              </Link>
              <Link
                href="/admin/testimonials/new"
                className={buttonVariants({ className: "rounded-chip px-6" })}
              >
                <IconPlus aria-hidden />
                Add testimonial
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Pending review"
              value={formatCount(waiting)}
              note={waiting ? "Action needed" : "All clear"}
              noteClassName={waiting ? "text-primary" : "text-success-ink"}
            />
            <Stat label="Submissions" value={formatCount(queue("submission").length)} note="Tools and skills" />
            <Stat
              label="Reader comments"
              value={formatCount(queue("comment").length)}
              note={`${formatCount(hiddenComments)} hidden`}
            />
            <Stat
              label="Testimonials"
              value={formatCount(queue("testimonial").length)}
              note={`${formatCount(liveQuotes)} published`}
              noteClassName={liveQuotes ? "text-success-ink" : undefined}
            />
          </dl>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-[clamp(1.25rem,4vw,2.5rem)] pt-6 pb-24">
        <nav
          aria-label="Moderation sections"
          className="bg-secondary inline-flex w-fit gap-1 rounded-chip border p-1"
        >
          {tabs.map(({ label, href, icon: TabIcon, active }) => {
            const className = cn(
              "inline-flex items-center gap-1.5 rounded-chip px-4 py-1.5 text-sm font-medium transition-colors [&_svg]:size-[17px]",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
            );
            // With nothing in any queue there is nothing to inspect.
            return href ? (
              <Link
                key={label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(className, !active && "hover:text-foreground")}
              >
                <TabIcon aria-hidden />
                {label}
              </Link>
            ) : (
              <span key={label} aria-disabled className={cn(className, "opacity-50")}>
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

const STATUS_CLASSES: Record<ModerationStatus, string> = {
  pending: "bg-primary/10 text-primary",
  approved: "bg-success/15 text-success-ink",
  hidden: "text-muted-foreground",
};

export function ModerationStatusBadge({ item }: { item: ModerationItem }) {
  return (
    <Badge variant="secondary" className={STATUS_CLASSES[item.status]}>
      {item.statusLabel}
    </Badge>
  );
}
