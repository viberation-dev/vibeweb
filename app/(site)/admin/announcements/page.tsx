import type { Metadata } from "next";

import { AnnouncementShell } from "@/components/features/admin/AnnouncementShell";
import { ContentListing } from "@/components/features/admin/ContentListing";
import { createClient } from "@/lib/integrations/supabase/server";
import { listAllContent } from "@/lib/queries/content";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Announcements" };

/** Every post behind /blog, drafts included. */
export default async function AdminAnnouncementsPage() {
  await requireStaff("/admin/announcements");

  const rows = await listAllContent(await createClient());
  // Only what the list shows: the bodies would be most of the page's weight.
  const items = rows
    .filter((row) => row.type === "announcement")
    .map(({ id, title, slug, type, pillar, status, announcement_kind }) => ({
      id,
      title,
      slug,
      type,
      pillar,
      status,
      announcement_kind,
    }));

  return (
    <AnnouncementShell tab="listing" items={items}>
      <ContentListing items={items} announcements />
    </AnnouncementShell>
  );
}
