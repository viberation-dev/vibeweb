import { IconArrowsLeftRight } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { compareHref } from "@/components/features/collections/CollectionCard";
import { buttonVariants } from "@/components/ui/button";
import type { CollectionGuide } from "@/lib/collection-guides";
import { isFreeToStart, monthLabel } from "@/lib/collections";
import type { Tool } from "@/lib/queries/tools";

/** The facts panel beside a collection's title. */
export function StackSnapshot({
  addedAt,
  tools,
  guide,
  save,
}: {
  addedAt: string;
  /** In the order they should be compared. */
  tools: Tool[];
  guide?: CollectionGuide;
  /** The Save control, shown here on phones only. */
  save: ReactNode;
}) {
  // Counted from each tool's own pricing, so the panel cannot go stale.
  const free = tools.filter((tool) => isFreeToStart(tool.pricing_tier)).length;
  const compare = compareHref(tools);

  return (
    <aside
      aria-label="Stack snapshot"
      className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-card-sm md:p-card"
    >
      <div className="border-border flex items-center justify-between gap-3 border-b pb-3 font-mono text-xs">
        <h2 className="text-primary tracking-wider uppercase">Stack snapshot</h2>
        <p className="text-muted-foreground">Added {monthLabel(addedAt)}</p>
      </div>
      <dl className="flex flex-col gap-3 text-[0.8125rem]">
        {tools.length ? (
          <Row label="Cost to start">
            {free === tools.length ? (
              <span className="bg-success/10 text-success-ink rounded-md px-2 py-0.5">
                Free to start
              </span>
            ) : (
              `${free} of ${tools.length} tools free to start`
            )}
          </Row>
        ) : null}
        {guide ? (
          <>
            <Row label="You finish with">{guide.finish}</Row>
            <Row label="Your work lives in">{guide.livesIn}</Row>
            <Row label="Best for">{guide.bestFor}</Row>
          </>
        ) : null}
      </dl>
      <div className="border-border flex gap-2 border-t pt-3">
        <div className="flex-1 md:hidden [&_button]:h-10">{save}</div>
        {compare ? (
          <Link
            href={compare}
            className={buttonVariants({
              variant: "outline",
              className: "bg-secondary h-10 flex-1 rounded-chip text-xs",
            })}
          >
            <IconArrowsLeftRight aria-hidden />
            <span>
              Compare<span className="max-md:sr-only"> these tools</span>
            </span>
          </Link>
        ) : null}
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="text-right text-xs font-medium text-balance tabular-nums">{children}</dd>
    </div>
  );
}
