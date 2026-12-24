import type { Metadata } from "next";

import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { CollectionCard } from "@/components/features/collections/CollectionCard";
import { CollectionsBrowser } from "@/components/features/collections/CollectionsBrowser";
import { CollectionSpotlight } from "@/components/features/collections/CollectionSpotlight";
import { SPOTLIGHT_SLUG } from "@/lib/collections";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import {
  getEntriesByCollection,
  listCollections,
} from "@/lib/queries/collections";

export const metadata: Metadata = {
  title: "Collections",
  description:
    "Starter stacks, already picked for you. Each one gathers the tools and guides for a single job, so you start from something instead of a blank page.",
};

// Public, published content only: cached and rebuilt every 5 minutes.
export const revalidate = 300;

export default async function CollectionsPage() {
  const supabase = createAnonClient();
  const collections = await listCollections(supabase);
  const entries = await getEntriesByCollection(
    supabase,
    collections.map((collection) => collection.id),
  );
  const spotlight =
    collections.find(({ slug }) => slug === SPOTLIGHT_SLUG) ?? collections[0];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 md:gap-8 md:p-6 md:py-8">
      <BookmarksProvider targetType="collection">
        <CollectionsBrowser
          spotlightId={spotlight?.id}
          spotlight={
            spotlight ? (
              <CollectionSpotlight
                collection={spotlight}
                entries={entries.get(spotlight.id) ?? []}
              />
            ) : null
          }
          items={collections.map((collection) => {
            const inside = entries.get(collection.id) ?? [];
            return {
              id: collection.id,
              category: collection.category,
              text: [
                collection.title,
                collection.description,
                ...inside.map((entry) =>
                  entry.kind === "tool" ? entry.tool.name : entry.content.title,
                ),
              ].join(" "),
              card: <CollectionCard collection={collection} entries={inside} />,
            };
          })}
        />
      </BookmarksProvider>
    </main>
  );
}
