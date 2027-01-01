import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ContentListing } from "@/components/features/admin/ContentListing";
import { ContentShell } from "@/components/features/admin/ContentShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { listAllContent } from "@/lib/queries/content";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Learn content" };

/** Every article, drafts included: the staff list (VIB-59). Announcements have their own. */
export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  await requireStaff("/admin/content");

  const [{ type }, rows] = await Promise.all([searchParams, listAllContent(await createClient())]);
  // Where this page listed announcements before they had their own section.
  if (type === "announcement") redirect("/admin/announcements");
  // Only what the list shows: the bodies would be most of the page's weight.
  const items = rows
    .filter((row) => row.type !== "announcement")
    .map(({ id, title, slug, type, pillar, status }) => ({ id, title, slug, type, pillar, status }));

  return (
    <ContentShell tab="listing" items={items}>
      <ContentListing items={items} />
    </ContentShell>
  );
}
