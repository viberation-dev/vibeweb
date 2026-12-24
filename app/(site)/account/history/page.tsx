import { IconCompass } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { ButtonIcon, buttonVariants } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { SectionHead } from "@/components/ui/section-head";
import { createClient } from "@/lib/integrations/supabase/server";
import { listBookmarks } from "@/lib/queries/bookmarks";
import { listHistory } from "@/lib/queries/history";
import { resolveTargetViews } from "@/lib/queries/resources";

export const metadata: Metadata = {
  title: "History",
  description: "The tools and guides you have looked at recently.",
};

/**
 * Recently viewed (§31, VIB-51).
 *
 * Reverse-chronological, one card per item, deduped by recordVisit rather
 * than here — the list is already one row per thing.
 */
export default async function HistoryPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    // The middleware already gates /account/history; this is the belt to its braces
    // and gives TypeScript a non-null user.
    redirect("/login?redirectTo=/account/history");
  }

  const [items, bookmarks] = await Promise.all([
    listHistory(supabase, data.user.id),
    listBookmarks(supabase, data.user.id),
  ]);

  const viewed = await resolveTargetViews(supabase, items);

  const bookmarkedIds = new Set(
    bookmarks.map((bookmark) => bookmark.target_id),
  );

  /*
   * Nothing deletes a history row when its tool goes away — no foreign key
   * can span a polymorphic target — so entries whose target has vanished are
   * dropped here rather than rendered as holes, the same as bookmarks.
   */
  const entries = items.flatMap((item) => {
    const target = viewed.get(item.target_id);
    return target ? [{ id: item.id, target }] : [];
  });

  return (
    <>
      <SectionHead
        level="h1"
        title="History"
        lede={
          entries.length
            ? "The tools and guides you have opened recently, newest first."
            : "Nothing viewed yet."
        }
        className="mb-7"
      />

      {entries.length ? (
        <ul className="grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
          {entries.map(({ id, target }) => (
            <li key={id}>
              <ResourceCard
                href={target.href}
                title={target.title}
                eyebrow={target.eyebrow}
                description={target.description}
                badges={target.badges}
                corner={
                  <BookmarkButton
                    targetType={target.targetType}
                    targetId={target.id}
                    bookmarked={bookmarkedIds.has(target.id)}
                    returnTo="/account/history"
                    iconOnly
                    itemName={target.title}
                  />
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <Panel className="text-center">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            Nothing viewed yet
          </h2>
          <p className="text-muted-foreground mx-auto mt-3 max-w-[46ch] leading-relaxed">
            Open a tool or a guide and it shows up here, so you can find your
            way back to it without remembering the name.
          </p>
          <div className="mt-7 flex justify-center">
            <Link
              href="/tools"
              className={buttonVariants({ variant: "pill", size: "pill-sm" })}
            >
              <ButtonIcon size="sm">
                <IconCompass />
              </ButtonIcon>
              Open the directory
            </Link>
          </div>
        </Panel>
      )}
    </>
  );
}
