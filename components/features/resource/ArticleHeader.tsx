import type { ReactNode } from "react";

import { SITE_BYLINE, type Person } from "@/lib/byline";
import { formatCount, pluralise } from "@/lib/plural";
import { cn } from "@/lib/utils";

/**
 * The header every long-form page opens with: where you are, what it is, who
 * wrote it, and the two things to do with it before reading.
 *
 * One component for /learn and /blog: they are views over the same `content`
 * table, and two hand-built headers would be two places to forget the
 * updated date.
 */
export type ArticleHeaderProps = {
  /** Lime label above the title — the pillar, or the content type. */
  kicker: string;
  title: string;
  /** One-line standfirst. The card preview, where a piece has no lede. */
  lede?: string | null;
  /** Defaults to the site byline, which is still every row's author. */
  author?: Person;
  /**
   * Credited after the author for shaping, drafting or editing it (VIB-235).
   * Absent on a piece nobody else worked on, which is most of them.
   */
  contributor?: Person | null;
  publishedAt: string;
  /** Only shown when it is a real revision, not the row's creation write. */
  updatedAt?: string | null;
  readingTime: string;
  viewCount?: number | null;
  /** Links to the thread when there is one. Absent where comments are off. */
  commentCount?: number | null;
  breadcrumb?: ReactNode;
  /** Beside the kicker: type, level, audience. */
  badges?: ReactNode;
  /** Save and copy link, opposite the byline. */
  actions?: ReactNode;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Whether the row has genuinely been revised since it was written.
 *
 * Every insert sets `updated_at` to the same instant as `created_at`, so a
 * naive check prints "Updated" on a piece that has never been touched. A
 * minute of slack covers a migration that writes the body and the tags in
 * two statements.
 */
function isRevised(publishedAt: string, updatedAt: string | null | undefined): boolean {
  if (!updatedAt) return false;
  return new Date(updatedAt).getTime() - new Date(publishedAt).getTime() > 60_000;
}

export function ArticleHeader({
  kicker,
  title,
  lede,
  author = SITE_BYLINE,
  contributor,
  publishedAt,
  updatedAt,
  readingTime,
  viewCount,
  commentCount,
  breadcrumb,
  badges,
  actions,
}: ArticleHeaderProps) {
  const revised = isRevised(publishedAt, updatedAt);

  return (
    <header className="flex flex-col gap-3 md:gap-4">
      {breadcrumb}

      <div className="flex flex-wrap items-center gap-1">
        <span className="bg-highlight text-highlight-foreground inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] leading-4 font-medium tracking-wide uppercase">
          {kicker}
        </span>
        {badges}
      </div>

      <div className="flex flex-col gap-2 md:gap-3">
        <h1 className="font-heading text-[32px] leading-[38px] font-bold tracking-tight text-balance md:text-[40px] md:leading-[46px]">
          {title}
        </h1>
        {lede ? (
          <p className="text-muted-foreground max-w-prose text-sm leading-[21px] text-pretty md:text-base md:leading-6">
            {lede}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <div className="flex min-w-0 items-center gap-2 md:gap-3">
          <span
            aria-hidden
            className="bg-primary text-primary-foreground font-heading flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold md:size-10 md:text-sm"
          >
            {author.initials}
          </span>
          <div className="min-w-0">
            <p className="text-xs leading-4 font-semibold md:text-sm md:leading-5">
              {author.name}
              {/*
                "with", not a second byline: a contributor shaped, drafted or
                edited the piece rather than writing it end to end.
              */}
              {contributor ? (
                <span className="text-muted-foreground text-[13px] font-normal"> with {contributor.name}</span>
              ) : null}
            </p>
            <p className="text-muted-foreground flex flex-wrap items-center gap-x-1 font-mono text-[11px] leading-4 tabular-nums md:gap-x-2">
              <time dateTime={publishedAt}>
                <span className="max-md:sr-only">Published </span>
                {dateFormat.format(new Date(publishedAt))}
              </time>
              {revised ? (
                <Fact>
                  <time dateTime={updatedAt!}>Updated {dateFormat.format(new Date(updatedAt!))}</time>
                </Fact>
              ) : null}
              <Fact>{readingTime}</Fact>
              {/* Only once it has been read: "0 views" on a new guide reads as neglect. */}
              {viewCount && viewCount > 0 ? (
                <Fact>
                  {formatCount(viewCount)} {pluralise(viewCount, "view")}
                </Fact>
              ) : null}
              {commentCount !== null && commentCount !== undefined ? (
                <Fact>
                  <a href="#comments" className="hover:text-foreground">
                    {formatCount(commentCount)} {pluralise(commentCount, "comment")}
                  </a>
                </Fact>
              ) : null}
            </p>
          </div>
        </div>
        {actions ? (
          // On a phone the two share the row equally, as wide as the text.
          <div className="flex items-center gap-1 max-md:w-full max-md:*:flex-1">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

function Fact({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden>·</span>
      <span>{children}</span>
    </>
  );
}

/** Type, level and audience, beside the lime label. */
export function ArticleBadge({ tinted = false, children }: { tinted?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-chip border px-3 py-0.5 text-[11px] leading-4 font-medium",
        tinted
          ? "bg-primary/10 text-primary-ink border-transparent"
          : "bg-muted/50 dark:bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
