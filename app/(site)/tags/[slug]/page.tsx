import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { listContent } from "@/lib/queries/content";
import { getTagBySlug } from "@/lib/queries/tags";
import { listTools } from "@/lib/queries/tools";
import { contentView, toolView } from "@/lib/resource-view";

type Props = { params: Promise<{ slug: string }> };

// The same for every reader, so cached and rebuilt hourly; saved state is
// filled in by BookmarksProvider in the browser.
export const revalidate = 3600;

// None at build time; each tag is rendered on its first request.
export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(createAnonClient(), slug);

  if (!tag) {
    return { title: "Tag not found" };
  }
  return {
    title: tag.name,
    description: `Tools and guides tagged ${tag.name}.`,
  };
}

/**
 * Tag landing (§31, VIB-50).
 *
 * A tag spans tools *and* Learn content, which is the whole reason this
 * route exists: `/tools?tag=` could only ever answer half the question, so a
 * tagged article sent you to a directory that had never heard of it.
 */
export default async function TagPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createAnonClient();
  const tag = await getTagBySlug(supabase, slug);

  if (!tag) {
    notFound();
  }

  // Both sides of the tag in one wave (VIB-56).
  const [tools, content] = await Promise.all([
    listTools(supabase, { tag: tag.slug }),
    listContent(supabase, { tag: tag.slug }),
  ]);

  // Tools first, then guides: a tag is most often a thing you want before it
  // is a thing you want to read about.
  const views = [
    ...tools.tools.map((tool) => toolView(tool)),
    ...content.items.map(contentView),
  ];
  const total = tools.total + content.total;

  return (
    <main className="mx-auto w-full max-w-6xl p-6">
      <Link
        href="/tools"
        className="text-sm text-muted-foreground hover:underline"
      >
        ← All tools
      </Link>

      <h1 className="mt-4 font-heading text-2xl font-semibold">{tag.name}</h1>
      <p className="mt-1 text-muted-foreground" aria-live="polite">
        {total === 0
          ? "Nothing carries this tag yet."
          : `${total} result${total === 1 ? "" : "s"} across tools and Learn.`}
      </p>

      {views.length ? (
        <BookmarksProvider>
        <ul className="mt-6 grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
          {views.map((view) => (
            <li key={`${view.targetType}:${view.id}`}>
              <ResourceCard
                href={view.href}
                title={view.title}
                eyebrow={view.eyebrow}
                description={view.description}
                badges={view.badges}
                difficulty={view.difficulty}
                meta={view.meta}
                corner={
                  <BookmarkButton
                    targetType={view.targetType}
                    targetId={view.id}
                    returnTo={`/tags/${tag.slug}`}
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
          Browse the{" "}
          <Link href="/tools" className="underline">
            directory
          </Link>{" "}
          or{" "}
          <Link href="/learn" className="underline">
            Learn
          </Link>{" "}
          instead.
        </p>
      )}
    </main>
  );
}
