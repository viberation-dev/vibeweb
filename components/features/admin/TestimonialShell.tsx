import { IconChecklist, IconEdit, IconListDetails, IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { EditorShell } from "@/components/features/admin/EditorShell";
import { Stat } from "@/components/features/admin/MediaParts";
import { buttonVariants } from "@/components/ui/button";
import { countLabel } from "@/lib/plural";
import type { Testimonial } from "@/lib/queries/testimonials";
import { HOMEPAGE_SLOTS } from "@/lib/testimonials";

/** The frame around the testimonials list and its editor. */
export function TestimonialShell({
  tab,
  items,
  children,
}: {
  tab: "listing" | "new" | "edit";
  /** Every testimonial, for the figures. */
  items: readonly Pick<Testimonial, "published" | "source_url">[];
  children: ReactNode;
}) {
  const published = items.filter((item) => item.published).length;
  const live = Math.min(published, HOMEPAGE_SLOTS);
  // The database refuses a row without a consent date, so the source is what can be missing.
  const sourced = items.filter((item) => item.source_url).length;
  const allSourced = items.length > 0 && sourced === items.length;

  return (
    <EditorShell
      title="Testimonials"
      blurb="Real quotes from real people, with consent dates and source links. The homepage displays the three lowest-order published quotes."
      status={`${countLabel(items.length, "quote")} · ${live} live on homepage`}
      actions={
        <>
          <Link
            href="/admin/moderation?queue=testimonial"
            className={buttonVariants({ variant: "outline", className: "bg-card rounded-chip px-4" })}
          >
            <IconChecklist aria-hidden />
            Moderation queue
          </Link>
          <Link href="/admin/testimonials/new" className={buttonVariants({ className: "rounded-chip px-6" })}>
            <IconPlus aria-hidden />
            New testimonial
          </Link>
        </>
      }
      stats={
        <>
          <Stat label="Total quotes" value={String(items.length)} note="RLS protected" />
          <Stat label="Published" value={String(published)} note="Public" noteClassName="text-success" />
          <Stat
            label="Homepage slots"
            value={String(HOMEPAGE_SLOTS)}
            note={live < HOMEPAGE_SLOTS ? `${live} filled` : "Lowest order"}
            noteClassName="text-primary"
          />
          <Stat
            label="Consent verified"
            value={items.length ? `${Math.round((sourced / items.length) * 100)}%` : "–"}
            note={items.length && !allSourced ? `${items.length - sourced} without a source` : "Dated & sourced"}
            noteClassName={allSourced ? "text-success" : undefined}
          />
        </>
      }
      tabs={[
        { label: "Listing", href: "/admin/testimonials", icon: IconListDetails, active: tab === "listing" },
        tab === "edit"
          ? { label: "Edit testimonial", href: "", icon: IconEdit, active: true }
          : { label: "New testimonial", href: "/admin/testimonials/new", icon: IconEdit, active: tab === "new" },
      ]}
    >
      {children}
    </EditorShell>
  );
}
