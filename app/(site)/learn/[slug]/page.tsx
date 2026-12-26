import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { AppreciateButton } from "@/components/features/discussion/AppreciateButton";
import { CommentThread } from "@/components/features/discussion/CommentThread";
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
import { createClient } from "@/lib/integrations/supabase/server";
import { siteUrl } from "@/lib/site-url";
import { contentPillarLabel, contentTypeLabel, learnHref, LEARN_TYPE_VALUES } from "@/lib/learn";
import { countCommentNodes } from "@/lib/comment-tree";
import { getAppreciationState } from "@/lib/queries/appreciations";
import { isBookmarked } from "@/lib/queries/bookmarks";
import { listComments } from "@/lib/queries/comments";
import {
  getContentBySlug,
  getContentBySlugs,
  getContentTags,
  incrementContentViews,
  listContentCached,
  type Content,
} from "@/lib/queries/content";
import { recordVisit } from "@/lib/queries/history";
import { ROLE_LEVELS } from "@/lib/role-level";
import { toGuideBlocks } from "@/lib/validation/guide";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const item = await getContentBySlug(supabase, slug);

  if (!item || item.type === "announcement") {
    return { title: "Not found" };
  }
  return { title: item.title, description: plainSummary(item.body) };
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
  const supabase = await createClient();

  /*
   * Two waves, not four. The row and the session do not depend on each other,
   * and neither do the tags and the saved state — issuing them serially cost
   * two extra Supabase round trips per view, which is the whole page budget
   * when the database is a continent away (VIB-56).
   */
  const [item, { data: auth }] = await Promise.all([
    getContentBySlug(supabase, slug),
    supabase.auth.getUser(),
  ]);

  if (!item || item.type === "announcement") {
    notFound();
  }

  /*
   * Signed-out visitors still see the button — pressing it sends them to
   * sign in and back. Only the saved/unsaved state needs a user.
   */
  const target = { targetType: "content", targetId: item.id } as const;

  const blocks = toGuideBlocks(item.blocks);
  const outline = blocks ? articleOutline(blocks) : [];
  const layout = layoutArticle(blocks ?? [], outline);
  const included = includedMedia(layout.sections);

  const [tags, bookmarked, appreciation, comments, related] = await Promise.all([
    getContentTags(supabase, item.id),
    auth.user
      ? isBookmarked(supabase, auth.user.id, target)
      : Promise.resolve(false),
    /*
     * Both discussion reads run in the same wave as the tags. They do not
     * depend on each other and the page cannot render without either, so
     * serialising them would add two round trips to a database that is a
     * continent away (the VIB-56 argument, again).
     */
    getAppreciationState(supabase, target, auth.user?.id),
    listComments(supabase, target, auth.user?.id),
    relatedItems(supabase, item, layout.related),
  ]);

  const commentCount = countCommentNodes(comments);

  /*
   * after() runs once the response has been sent, so neither write adds
   * latency to the page the reader is waiting on, and a slow or failed one
   * cannot break the render (the pattern the tool detail view counter
   * established).
   *
   * The counter runs for everyone; the history row only for a signed-in
   * reader. Popularity is a fact about the article, history is a fact about
   * the person — gating the counter on a session would have made "Top" mean
   * "most read by people who happened to be logged in".
   */
  const userId = auth.user?.id;
  after(async () => {
    await incrementContentViews(supabase, item.slug);
    if (userId) {
      await recordVisit(supabase, userId, {
        targetType: "content",
        targetId: item.id,
      });
    }
  });

  const returnTo = `/learn/${item.slug}`;
  const url = `${siteUrl}${returnTo}`;
  const level = ROLE_LEVELS.find(({ value }) => value === item.role_level);

  return (
    <ArticleShell outline={outline} included={included}>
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
              bookmarked={bookmarked}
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
          <AppreciateButton
            target={target}
            count={appreciation.count}
            mine={appreciation.mine}
            returnTo={returnTo}
          />
        }
      />

      <CommentThread
        target={target}
        returnTo={returnTo}
        comments={comments}
        signedIn={Boolean(auth.user)}
      />
    </ArticleShell>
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
  supabase: Awaited<ReturnType<typeof createClient>>,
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
