import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import {
  LiveAppreciateButton,
  LiveCommentThread,
} from "@/components/features/discussion/LiveDiscussion";
import { RecordView } from "@/components/features/history/RecordView";
import { ArticleBody, Prose } from "@/components/features/resource/ArticleBody";
import { Breadcrumb } from "@/components/features/resource/Breadcrumb";
import { ArticleFooter } from "@/components/features/resource/ArticleFooter";
import { ArticleBadge, ArticleHeader } from "@/components/features/resource/ArticleHeader";
import { ArticleContents, ArticleShell } from "@/components/features/resource/ArticleShell";
import { CopyLinkButton } from "@/components/features/resource/CopyLinkButton";
import { RelatedGuides, type RelatedItem } from "@/components/features/resource/RelatedGuides";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { includedMedia, layoutArticle, linkKind, type ArticleLink } from "@/lib/article-layout";
import { articleOutline } from "@/lib/article-outline";
import { person } from "@/lib/byline";
import { readingMinutes, readingTimeLabel } from "@/lib/reading-time";
import { breadcrumbLd, plainSummary } from "@/lib/structured-data";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { siteUrl } from "@/lib/site-url";
import { contentPillarLabel, contentTypeLabel, learnHref, LEARN_TYPE_VALUES } from "@/lib/learn";
import { countCommentNodes } from "@/lib/comment-tree";
import { getAppreciationState } from "@/lib/queries/appreciations";
import { listComments } from "@/lib/queries/comments";
import {
  getContentBySlug,
  getContentBySlugs,
  getContentTags,
  listContentCached,
  type Content,
} from "@/lib/queries/content";
import { ROLE_LEVELS } from "@/lib/role-level";
import { toGuideBlocks } from "@/lib/validation/guide";

type Props = { params: Promise<{ slug: string }> };

// Cached and the same for every reader: saved state, likes, the comment box
// and history are filled in by the browser.
export const revalidate = 3600;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getContentBySlug(createAnonClient(), slug);

  if (!item || item.type === "announcement") {
    return { title: "Not found" };
  }
  return {
    title: item.title,
    description: plainSummary(item.body),
    // A course page only points at someone else's course: useful here, thin in search.
    ...(item.type === "course_link" ? { robots: { index: false } } : {}),
  };
}

/**
 * One route for every content type except announcements.
 *
 * `help_article` and `role_guide` render here alongside the editorial types
 * — migration 03's `content` table is the documentation system, so there is
 * no second set of routes or templates to keep in sync (§34).
 *
 * `announcement` is the exception (VIB-106): it has its own stream at /blog
 * and its own detail route. Slugs are unique across `content`, so without
 * the check below a post would answer at both /learn/x and /blog/x — two
 * URLs for one thing, which is a duplicate rather than a convenience.
 */
export default async function ContentPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createAnonClient();
  const item = await getContentBySlug(supabase, slug);

  if (!item || item.type === "announcement") {
    notFound();
  }

  const target = { targetType: "content", targetId: item.id } as const;

  const blocks = toGuideBlocks(item.blocks);
  const outline = blocks ? articleOutline(blocks) : [];
  const layout = layoutArticle(blocks ?? [], outline);
  const included = includedMedia(layout.sections);

  // The discussion reads here are a signed-out reader's; LiveDiscussion
  // re-reads them in the browser for a signed-in one.
  const [tags, appreciation, comments, related] = await Promise.all([
    getContentTags(supabase, item.id),
    getAppreciationState(supabase, target),
    listComments(supabase, target),
    relatedItems(supabase, item, layout.related),
  ]);

  const commentCount = countCommentNodes(comments);

  const returnTo = `/learn/${item.slug}`;
  const url = `${siteUrl}${returnTo}`;
  const level = ROLE_LEVELS.find(({ value }) => value === item.role_level);

  return (
    <BookmarksProvider targetType="content">
    <ArticleShell outline={outline} included={included}>
      <RecordView targetType="content" targetId={item.id} slug={item.slug} />
      {item.type === "course_link" ? <span hidden data-no-ads /> : null}
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: item.title,
            description: plainSummary(item.body),
            datePublished: item.created_at,
            dateModified: item.updated_at,
            publisher: { "@id": `${siteUrl}/#organization` },
          },
          breadcrumbLd([
            { name: "Learn", path: "/learn" },
            { name: item.title, path: `/learn/${item.slug}` },
          ]),
        ]}
      />

      <ArticleHeader
        breadcrumb={
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Learn", href: "/learn" },
              {
                label: contentTypeLabel(item.type),
                href: learnHref({ type: item.type }),
              },
              { label: item.title },
            ]}
          />
        }
        kicker={
          item.pillar ? contentPillarLabel(item.pillar) : contentTypeLabel(item.type)
        }
        title={item.title}
        /*
         * `body` is the standfirst for a structured guide and the whole
         * piece for everything else (VIB-192 keeps a short plain summary
         * beside the blocks). So it is the lede only when blocks exist —
         * otherwise the article would be printed twice, once large and grey.
         *
         * Not the card preview: that truncates at 160 characters, which is
         * right on a card and reads as a broken sentence under a headline.
         */
        lede={blocks ? item.body : null}
        contributor={person(item.contributor_key)}
        publishedAt={item.created_at}
        updatedAt={item.updated_at}
        readingTime={readingTimeLabel(item.body, item.blocks)}
        viewCount={item.view_count}
        commentCount={commentCount}
        badges={
          <>
            {/* Without a pillar the kicker already says the type. */}
            {item.pillar ? (
              <Link href={learnHref({ type: item.type })}>
                <ArticleBadge>{contentTypeLabel(item.type)}</ArticleBadge>
              </Link>
            ) : null}
            {level ? (
              <Link href={learnHref({ level: level.value })}>
                <ArticleBadge tinted>{level.label}</ArticleBadge>
              </Link>
            ) : null}
            {/* Only docs carry an audience, and "enduser" is every reader. */}
            {item.audience && item.audience !== "enduser" ? (
              <ArticleBadge>For {item.audience}s</ArticleBadge>
            ) : null}
          </>
        }
        actions={
          <>
            <BookmarkButton
              targetType="content"
              targetId={item.id}
              returnTo={returnTo}
              pillLabel={`Save ${contentTypeLabel(item.type).toLowerCase()}`}
            />
            <CopyLinkButton url={url} />
          </>
        }
      />

      <ArticleContents outline={outline} included={included} />

      {blocks ? (
        <ArticleBody sections={layout.sections} ids={layout.ids} />
      ) : item.body ? (
        item.type === "cheatsheet" ? (
          /*
           * Preformatted: a cheatsheet lines its columns up with runs of
           * spaces, which only works unwrapped in a fixed-width font. It keeps
           * its own size too, since scaling it is how columns start to wrap.
           */
          <div className="bg-card overflow-x-auto rounded-xl border p-4 font-mono text-[13px] leading-6 whitespace-pre-wrap">
            {item.body}
          </div>
        ) : (
          // Plain text, not Markdown: nothing an author types becomes HTML.
          <Prose body={item.body} lead />
        )
      ) : null}

      <RelatedGuides items={related} />

      <ArticleFooter
        url={url}
        title={item.title}
        tags={tags}
        action={
          <LiveAppreciateButton
            target={target}
            count={appreciation.count}
            returnTo={returnTo}
          />
        }
      />

      <LiveCommentThread target={target} returnTo={returnTo} comments={comments} />
    </ArticleShell>
    </BookmarksProvider>
  );
}

/**
 * What to read next.
 *
 * The links a guide ends on are its author's own picks, so they win; each one
 * that points at a guide gets that guide's pillar and reading time. A piece
 * that ends without any gets the newest from its own pillar.
 */
async function relatedItems(
  supabase: ReturnType<typeof createAnonClient>,
  item: Content,
  links: ArticleLink[],
): Promise<RelatedItem[]> {
  const meta = (row: Content) =>
    `${row.pillar ? contentPillarLabel(row.pillar) : contentTypeLabel(row.type)} · ${readingMinutes(row.body, row.blocks)} min`;

  if (links.length) {
    const slugOf = (href: string) => href.match(/^\/learn\/([^/?#]+)/)?.[1];
    const rows = await getContentBySlugs(supabase, links.flatMap(({ href }) => slugOf(href) ?? []));
    return links.map(({ label, href }) => {
      const row = rows.find(({ slug }) => slug === slugOf(href));
      return { title: label, href, meta: row ? meta(row) : linkKind(href) };
    });
  }

  const { items } = await listContentCached(
    item.pillar ? { types: LEARN_TYPE_VALUES, pillar: item.pillar } : { types: [item.type] },
  );
  return items
    .filter(({ slug }) => slug !== item.slug)
    .slice(0, 3)
    .map((row) => ({ title: row.title, href: `/learn/${row.slug}`, meta: meta(row) }));
}
