import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleBody } from "@/components/features/resource/ArticleBody";
import { ArticleHeader } from "@/components/features/resource/ArticleHeader";
import { ArticleShell } from "@/components/features/resource/ArticleShell";
import { ArticleCover, ContentBody } from "@/components/features/resource/ContentBody";
import { announcementKind } from "@/lib/announcement-kind";
import { layoutArticle } from "@/lib/article-layout";
import { articleOutline } from "@/lib/article-outline";
import { person } from "@/lib/byline";
import { createClient } from "@/lib/integrations/supabase/server";
import { contentHref, contentPillarLabel, contentTypeLabel } from "@/lib/learn";
import { getContentById } from "@/lib/queries/content";
import { readingTimeLabel } from "@/lib/reading-time";
import { requireStaff } from "@/lib/staff";
import { toGuideBlocks } from "@/lib/validation/guide";

export const metadata: Metadata = { title: "Preview" };

/**
 * An article as readers will see it, drafts included. The public pages are
 * cached and read as a signed-out visitor, so a draft 404s there even for
 * staff.
 */
export default async function PreviewContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaff(`/admin/content/${id}/preview`);

  const item = await getContentById(await createClient(), id);
  if (!item) notFound();

  const blocks = toGuideBlocks(item.blocks);
  const outline = blocks ? articleOutline(blocks) : [];
  const layout = layoutArticle(blocks ?? [], outline);

  return (
    <>
      <p className="bg-primary/10 text-primary-ink border-b px-4 py-2 text-center text-sm">
        {item.status === "draft" ? "Draft preview. Only staff can see this. " : "Preview of the published article. "}
        <Link href={`/admin/content/${item.id}`} className="font-medium underline">
          Edit
        </Link>
        {item.status === "published" ? (
          <>
            {" · "}
            <Link href={contentHref(item.type, item.slug)} className="font-medium underline">
              Open the live page
            </Link>
          </>
        ) : null}
      </p>
      <ArticleShell outline={outline}>
        <ArticleHeader
          kicker={item.type === "announcement" ? announcementKind(item.announcement_kind).label : item.pillar ? contentPillarLabel(item.pillar) : contentTypeLabel(item.type)}
          title={item.title}
          lede={blocks ? item.body : null}
          contributor={person(item.contributor_key)}
          publishedAt={item.created_at}
          updatedAt={item.updated_at}
          readingTime={readingTimeLabel(item.body, item.blocks)}
        />
        <ArticleCover item={item} />
        {blocks ? <ArticleBody sections={layout.sections} ids={layout.ids} /> : <ContentBody item={item} />}
      </ArticleShell>
    </>
  );
}
