import type { Metadata } from "next";

import { CollectionListing } from "@/components/features/admin/CollectionListing";
import { CollectionShell } from "@/components/features/admin/CollectionShell";
import { loadCollectionRows } from "@/lib/collection-rows";
import { createClient } from "@/lib/integrations/supabase/server";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Collections" };

/** Every curated stack: the staff list. */
export default async function AdminCollectionsPage() {
  await requireStaff("/admin/collections");
  const items = await loadCollectionRows(await createClient());

  return (
    <CollectionShell tab="listing" items={items}>
      <CollectionListing items={items} />
    </CollectionShell>
  );
}
