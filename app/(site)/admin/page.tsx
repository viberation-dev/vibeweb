import { IconArrowLeft, IconPalette, IconPlus } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AdminAside } from "@/components/features/admin/AdminAside";
import { ModuleGrid, type ModuleCard } from "@/components/features/admin/ModuleGrid";
import { ReviewQueue } from "@/components/features/admin/ReviewQueue";
import { StatTiles, type StatTile } from "@/components/features/admin/StatTiles";
import { buttonVariants } from "@/components/ui/button";
import { adminModulesFor } from "@/lib/admin-modules";
import { isSuperAdmin, staffLabel } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { countLabel } from "@/lib/plural";
import { getAdminOverview } from "@/lib/queries/admin-overview";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Staff" };

/** "2 drafts", or nothing when the read failed. */
const draftsHint = (drafts: number | null) =>
  drafts === null ? undefined : countLabel(drafts, "draft");

/**
 * The staff dashboard: numbers, sections, the review list and recent edits.
 *
 * The section cards come from lib/admin-modules.ts, which also builds the tab
 * bar and the sidebar. Widths are container queries, not viewport ones,
 * because the sidebar takes a varying share of the window.
 */
export default async function AdminPage() {
  const profile = await requireStaff("/admin");
  const superAdmin = isSuperAdmin(profile.app_role);
  const overview = await getAdminOverview(await createClient(), superAdmin);

  const modules: ModuleCard[] = adminModulesFor(superAdmin).map((module) => {
    const count = overview.counts[module.id];
    return {
      ...module,
      countLabel: module.noun && count != null ? countLabel(count, ...module.noun) : undefined,
    };
  });

  const tiles: StatTile[] = [
    {
      label: "Tools",
      value: overview.counts.tools ?? null,
      hint: overview.toolsThisMonth === null ? undefined : `${overview.toolsThisMonth} in 30 days`,
      icon: "tools",
      href: "/admin/tools",
    },
    {
      label: "Learn content",
      value: overview.counts.content ?? null,
      hint: draftsHint(overview.contentDrafts),
      icon: "content",
      href: "/admin/content",
    },
    {
      label: "Comparisons",
      value: overview.counts.comparisons ?? null,
      hint: draftsHint(overview.comparisonDrafts),
      icon: "comparisons",
      href: "/admin/comparisons",
    },
    {
      label: "To review",
      value: overview.review?.open ?? null,
      icon: "comments",
      href: "#review",
    },
  ];

  return (
    <main className="@container w-full">
      <div className="bg-secondary border-b">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-[clamp(1.25rem,4vw,2.5rem)] py-6">
          <Link
            href="/tools"
            className="text-muted-foreground hover:text-primary inline-flex w-fit items-center gap-1 text-xs font-medium"
          >
            <IconArrowLeft aria-hidden className="size-4" />
            Back to directory
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl font-bold tracking-[-0.04em] @3xl:text-4xl">
                What needs editing?
              </h1>
              <p className="text-muted-foreground mt-1.5 max-w-2xl text-pretty">
                {superAdmin
                  ? "Tools, learn content, announcements, comparisons, testimonials, comments and site settings, in one place."
                  : "Tools, learn content, announcements, comparisons, testimonials and comments, in one place."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {superAdmin ? (
                <Link
                  href="/admin/settings"
                  className={buttonVariants({
                    variant: "outline",
                    className: "px-4",
                  })}
                >
                  <IconPalette aria-hidden />
                  Design &amp; style
                </Link>
              ) : null}
              <Link
                href="/admin/tools/new"
                className={buttonVariants({ className: "px-4" })}
              >
                <IconPlus aria-hidden />
                Add new tool
              </Link>
            </div>
          </div>

          <StatTiles tiles={tiles} />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-gutter-xl px-[clamp(1.25rem,4vw,2.5rem)] py-6 @5xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="@container flex min-w-0 flex-col gap-gutter-xl">
          <ModuleGrid modules={modules} />
          <ReviewQueue review={overview.review} />
        </div>
        <AdminAside
          name={profile.email ?? profile.username ?? "Staff"}
          roleLabel={staffLabel(profile.app_role) ?? ""}
          activity={overview.activity}
        />
      </div>
    </main>
  );
}
