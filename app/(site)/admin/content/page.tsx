import type { Metadata } from "next";

import { ContentListing } from "@/components/features/admin/ContentListing";
import { ContentShell } from "@/components/features/admin/ContentShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { CONTENT_TYPES } from "@/lib/learn";
import { listAllContent } from "@/lib/queries/content";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Learn content" };

/** Every article, drafts included: the staff list (VIB-59). */
export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  await requireStaff("/admin/content");

  const [{ type }, rows] = await Promise.all([searchParams, listAllContent(await createClient())]);
  const initialType = CONTENT_TYPES.find((value) => value === type) ?? "all";
  // Only what the list shows: the bodies would be most of the page's weight.
  const items = rows.map(({ id, title, slug, type, pillar, status }) => ({ id, title, slug, type, pillar, status }));

  return (
    <ContentShell tab="listing" items={items}>
      {/* Keyed, so following a ?type= link from this same page applies it. */}
      <ContentListing key={initialType} items={items} initialType={initialType} />
    </ContentShell>
  );
}
