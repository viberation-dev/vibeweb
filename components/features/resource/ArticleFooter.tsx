import Link from "next/link";
import type { ReactNode } from "react";

import { CopyLinkButton } from "@/components/features/resource/CopyLinkButton";
import { pillClass } from "@/components/features/resource/pill";
import { ShareMenu } from "@/components/features/resource/ShareMenu";
import { SITE_BYLINE } from "@/lib/byline";

/**
 * Below the body of a long-form page: appreciate, share, tags, who wrote it.
 *
 * The same order on /learn and /blog. The URL comes from the page, not from
 * `window.location`, so what gets shared is the piece's clean address.
 */
export function ArticleFooter({
  url,
  title,
  tags,
  action,
}: {
  url: string;
  title: string;
  tags?: { id: string; name: string; slug: string }[];
  /** The appreciate control: a Server Action form, so it is passed in. */
  action?: ReactNode;
}) {
  return (
    <footer className="flex flex-col gap-4 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {action}
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground mr-1 text-xs font-medium max-sm:hidden">Share</span>
          <CopyLinkButton url={url} iconOnly />
          <ShareMenu url={url} title={title} />
        </div>
      </div>

      {tags?.length ? (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-muted-foreground mr-1 text-xs font-medium">Tagged</span>
          {tags.map((tag) => (
            <Link key={tag.id} href={`/tags/${tag.slug}`} className={pillClass}>
              {tag.name}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="bg-muted/50 dark:bg-muted flex items-center gap-3 rounded-xl border p-card-sm">
        <span
          aria-hidden
          className="bg-primary text-primary-foreground font-heading flex size-12 shrink-0 items-center justify-center rounded-full font-semibold"
        >
          {SITE_BYLINE.initials}
        </span>
        <div className="min-w-0">
          <p className="font-heading leading-[22px] font-semibold">{SITE_BYLINE.name}</p>
          <p className="text-muted-foreground mt-0.5 text-[13px] leading-[18px] text-pretty">{SITE_BYLINE.bio}</p>
        </div>
      </div>
    </footer>
  );
}
