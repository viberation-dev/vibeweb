import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { getSiteSettings } from "@/lib/queries/settings";
import {
  getCollectionBySlug,
  getCollectionEntries,
} from "@/lib/queries/collections";
import { contentView, toolView } from "@/lib/resource-view";

type Props = { params: Promise<{ slug: string }> };

// The same for every reader, so cached and rebuilt hourly; admin saves clear
// it sooner. None are built ahead; each is rendered on its first request.
export const revalidate = 3600;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(createAnonClient(), slug);

  if (!collection) {
    return { title: "Collection not found" };
  }
  return {
    title: collection.title,
    description: collection.description ?? undefined,
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createAnonClient();
  const collection = await getCollectionBySlug(supabase, slug);

  if (!collection) {
    notFound();
  }

  /*
   * Signed-out visitors still see Save buttons; pressing one sends them to
   * sign in. Which ones read as saved is filled in by BookmarksProvider in
   * the browser, for both kinds, since a collection mixes tools and articles.
   */
  const [entries, settings] = await Promise.all([
    getCollectionEntries(supabase, collection.id),
    getSiteSettings(supabase),
  ]);

  const views = entries.map((entry) =>
    entry.kind === "tool"
      ? toolView(entry.tool, settings)
      : contentView(entry.content),
  );

  const returnTo = `/collections/${collection.slug}`;

  return (
    <main className="mx-auto w-full max-w-6xl p-6">
      <Link
        href="/collections"
        className="text-sm text-muted-foreground hover:underline"
      >
        ← All collections
      </Link>

      <h1 className="mt-4 font-heading text-3xl font-semibold">
        {collection.title}
      </h1>
      {collection.description ? (
        <p className="mt-2 text-lg text-muted-foreground">
          {collection.description}
        </p>
      ) : null}

      {views.length ? (
        <BookmarksProvider>
        <ul className="mt-8 grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
          {views.map((view) => (
            <li key={`${view.targetType}:${view.id}`}>
              <ResourceCard
                href={view.href}
                title={view.title}
                eyebrow={view.eyebrow}
                description={view.description}
                flag={view.flag}
                badges={view.badges}
                difficulty={view.difficulty}
                meta={view.meta}
                corner={
                  <BookmarkButton
                    targetType={view.targetType}
                    targetId={view.id}
                    returnTo={returnTo}
                    iconOnly
                    itemName={view.title}
                  />
                }
              />
            </li>
          ))}
        </ul>
        </BookmarksProvider>
      ) : (
        <p className="mt-8 text-muted-foreground">
          Nothing in this collection yet — or everything in it has since been
          removed.
        </p>
      )}
    </main>
  );
}
