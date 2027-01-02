import {
  IconArrowLeft,
  IconChecklist,
  IconInbox,
  IconListDetails,
  IconMessageCheck,
  IconStack2,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Stat } from "@/components/features/admin/MediaParts";
import { buttonVariants } from "@/components/ui/button";
import { countLabel } from "@/lib/plural";
import { averageTurnaround, submissionHref, type Submission } from "@/lib/submissions";
import { cn } from "@/lib/utils";

/**
 * The frame around the submissions list and the Review Studio. The tabs are
 * real routes, like the Learn content ones, so an open submission has its own
 * address.
 */
export function SubmissionShell({
  current,
  items,
  children,
}: {
  /** The submission open in the studio, or null on the list. */
  current: Submission | null;
  /** Every submission, for the figures. */
  items: readonly Submission[];
  children: ReactNode;
}) {
  const count = (status: Submission["status"]) => items.filter((item) => item.status === status).length;
  const pending = count("pending");
  // The longest wait is the next one to review.
  const next = current ?? items.findLast((item) => item.status === "pending") ?? items[0];
  const tabs = [
    { label: "Listing", href: "/admin/submissions", icon: IconListDetails, active: !current },
    {
      label: "Review Studio",
      href: next ? submissionHref(next) : null,
      icon: IconMessageCheck,
      active: current !== null,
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
              <IconInbox aria-hidden className="text-primary size-4" />
              {countLabel(pending, "submission")} awaiting review
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-3xl font-bold tracking-[-0.04em] md:text-[2.5rem] md:leading-tight">
                Submissions
              </h1>
              <p className="text-muted-foreground mt-1 max-w-2xl text-pretty">
                Review tools and skills sent in by visitors, check their links and slugs, and publish
                approved ones straight to /tools and /skills.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href="/admin/moderation"
                className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
              >
                <IconChecklist aria-hidden />
                All moderation
              </Link>
              <Link href="/admin/tools" className={buttonVariants({ className: "rounded-chip px-6" })}>
                <IconStack2 aria-hidden />
                Open tools directory
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Pending review" value={String(pending)} note="New" noteClassName="text-primary" />
            <Stat label="Approved" value={String(count("approved"))} note="In /tools" noteClassName="text-success" />
            <Stat label="Needs info" value={String(count("needs_info"))} note="Awaiting reply" />
            <Stat label="Avg turnaround" value={averageTurnaround(items) ?? "–"} note="Sent to decided" />
          </dl>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-[clamp(1.25rem,4vw,2.5rem)] pt-6 pb-24">
        <nav
          aria-label="Submissions sections"
          className="bg-secondary inline-flex w-fit gap-1 rounded-chip border p-1"
        >
          {tabs.map(({ label, href, icon: TabIcon, active }) =>
            href ? (
              <Link
                key={label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-chip px-4 py-1.5 text-sm font-medium transition-colors [&_svg]:size-[17px]",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <TabIcon aria-hidden />
                {label}
              </Link>
            ) : null,
          )}
        </nav>
        {children}
      </div>
    </main>
  );
}
