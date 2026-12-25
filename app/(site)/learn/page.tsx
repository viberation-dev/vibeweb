import { IconArrowRight } from "@tabler/icons-react";
import type { Metadata } from "next";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { FeaturedGuide } from "@/components/features/learn/FeaturedGuide";
import { LearnBrowser } from "@/components/features/learn/LearnBrowser";
import { LearnIcon } from "@/components/features/learn/LearnIcon";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import {
  contentHref,
  contentPillarLabel,
  contentPreview,
  contentTypeLabel,
  LEARN_TYPE_VALUES,
} from "@/lib/learn";
import { FEATURED_GUIDE, LEARN_BLURBS } from "@/lib/learn-cards";
import { listContent, type Content } from "@/lib/queries/content";
import { readingMinutes } from "@/lib/reading-time";
import { roleLevelLabel } from "@/lib/role-level";

export const metadata: Metadata = {
  title: "Learn",
  description:
    "Plain-English guides, articles and cheatsheets for building with AI, matched to the level you are actually at.",
  // The filters narrow the same list, so they fold into it (VIB-245).
  alternates: { canonical: "/learn" },
};

// Public, published content only: cached and rebuilt every 5 minutes.
export const revalidate = 300;

/** Learn hub (VIB-85). */
export default async function LearnPage() {
  // ponytail: every piece on one page, filtered in the browser. Fine to a
  // couple of hundred; bring back paging past that.
  const { items } = await listContent(createAnonClient(), {
    types: [...LEARN_TYPE_VALUES, "announcement"],
    pageSize: 1000,
  });
  // Grouped in the order of the filter chips, newest first within each.
  const pieces = LEARN_TYPE_VALUES.flatMap((type) =>
    items.filter((item) => item.type === type),
  );
  const featured = pieces.find((item) => item.slug === FEATURED_GUIDE.slug);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 md:gap-8 md:p-6 md:py-8">
      <BookmarksProvider targetType="content">
        <LearnBrowser
          blogCount={items.length - pieces.length}
          featured={featured ? <FeaturedGuide item={featured} /> : null}
          items={pieces.map((item) => {
            const blurb =
              LEARN_BLURBS[item.slug] ??
              contentPreview(item.type, item.body, item.blocks);
            return {
              id: item.id,
              type: item.type,
              pillar: item.pillar,
              level: item.role_level,
              text: [
                item.title,
                blurb,
                contentTypeLabel(item.type),
                item.pillar ? contentPillarLabel(item.pillar) : null,
              ].join(" "),
              card: <LearnCard item={item} blurb={blurb} />,
            };
          })}
        />
      </BookmarksProvider>
    </main>
  );
}

function LearnCard({ item, blurb }: { item: Content; blurb: string | null }) {
  return (
    <ResourceCard
      className="motion-lift motion-reveal hover:border-primary max-md:gap-3 max-md:p-card-sm"
      href={contentHref(item.type, item.slug)}
      title={item.title}
      description={blurb}
      top={
        <div className="flex items-center justify-between gap-2">
          <span className="bg-secondary text-muted-foreground inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-xs font-medium">
            <LearnIcon item={item} className="text-primary size-3.5" />
            {contentTypeLabel(item.type)}
          </span>
          <div className="-mr-1 flex items-center gap-1">
            {/* A course lives elsewhere; our note on it is not its length. */}
            {item.type === "course_link" ? null : (
              <span className="text-muted-foreground font-mono text-[0.6875rem] tabular-nums">
                {readingMinutes(item.body, item.blocks)} min
              </span>
            )}
            {/* z-10 lifts it above the link's covering ::after. */}
            <div className="relative z-10">
              <BookmarkButton
                targetType="content"
                targetId={item.id}
                returnTo="/learn"
                iconOnly
                itemName={item.title}
              />
            </div>
          </div>
        </div>
      }
      note={
        <>
          <span className="text-muted-foreground font-mono text-[0.6875rem]">
            {[
              item.pillar ? contentPillarLabel(item.pillar) : null,
              roleLevelLabel(item.role_level),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {/* Drawn as a link, but the title's link is what a click lands on. */}
          <span
            aria-hidden
            className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-medium"
          >
            Read
            <IconArrowRight className="size-3.5" />
          </span>
        </>
      }
    />
  );
}
