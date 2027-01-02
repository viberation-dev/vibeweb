import type { SupabaseClient } from "@supabase/supabase-js";

import type { CollectionRow } from "@/components/features/admin/CollectionListing";
import { getEntriesByCollection, listCollections } from "@/lib/queries/collections";
import type { Database } from "@/types/supabase";

/** What the staff list and its figures show, the spotlight first, then newest. */
export async function loadCollectionRows(client: SupabaseClient<Database>): Promise<CollectionRow[]> {
  const collections = await listCollections(client);
  const entries = await getEntriesByCollection(
    client,
    collections.map(({ id }) => id),
  );

  return collections
    .toSorted(
      (a, b) =>
        Number(b.is_spotlight) - Number(a.is_spotlight) || b.created_at.localeCompare(a.created_at),
    )
    .map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      category: row.category,
      status: row.status,
      spotlight: row.is_spotlight,
      cover: row.cover_image,
      tools: (entries.get(row.id) ?? []).flatMap((entry) =>
        entry.kind === "tool" ? [entry.tool.name] : [],
      ),
    }));
}
