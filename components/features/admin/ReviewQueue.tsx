import Link from "next/link";

import { publishTestimonialAction } from "@/app/(site)/admin/testimonials/actions";
import { declineSkillAction } from "@/app/(site)/admin/tools/actions";
import { moderateCommentAction } from "@/app/(site)/discussion-actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminOverview, ReviewItem } from "@/lib/queries/admin-overview";
import { moderationHref } from "@/lib/moderation";
import { timeAgo } from "@/lib/time-ago";

const KIND_LABELS: Record<ReviewItem["kind"], string> = {
  comment: "Comment",
  testimonial: "Testimonial",
  skill: "Skill submission",
};

/** New comments, draft testimonials and submitted skills, each with its one-click action. */
export function ReviewQueue({ review }: { review: AdminOverview["review"] }) {
  return (
    <section
      id="review"
      aria-labelledby="review-heading"
      className="bg-card scroll-mt-24 rounded-2xl border p-card"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="review-heading" className="font-heading text-xl font-semibold tracking-tight">
            To review
          </h2>
          <p className="text-muted-foreground text-sm">
            Comments from the last 7 days, testimonials not published yet and submitted skills.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {review ? <Badge variant="secondary">{review.open} open</Badge> : null}
          <Link href="/admin/moderation" className="text-primary text-sm font-medium hover:underline">
            Open moderation
          </Link>
        </div>
      </header>

      {!review ? (
        <p role="status" className="text-muted-foreground mt-4 text-sm">
          This list could not be loaded. Refresh to try again.
        </p>
      ) : review.items.length === 0 ? (
        <p className="text-muted-foreground mt-4 text-sm">Nothing waiting.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {review.items.map((item) => (
            <li
              key={`${item.kind}-${item.id}`}
              className="bg-secondary flex flex-col justify-between gap-3 rounded-xl border p-3 @xl:flex-row @xl:items-center"
            >
              <div className="min-w-0">
                <p className="text-primary flex items-center gap-2 font-mono text-[0.6875rem]">
                  {KIND_LABELS[item.kind]}
                  <span className="text-muted-foreground">{timeAgo(item.at)}</span>
                  {item.hidden ? <Badge variant="outline">Hidden</Badge> : null}
                </p>
                <Link
                  href={moderationHref({
                    kind: item.kind === "skill" ? "submission" : item.kind,
                    id: item.id,
                  })}
                  className="text-sm font-semibold hover:underline"
                >
                  {item.title}
                </Link>
                <p className="text-muted-foreground line-clamp-2 text-sm break-words">
                  {item.detail}
                </p>
              </div>
              <ItemActions item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ItemActions({ item }: { item: ReviewItem }) {
  if (item.kind === "comment") {
    return (
      <form action={moderateCommentAction} className="shrink-0">
        <input type="hidden" name="comment_id" value={item.id} />
        <input type="hidden" name="return_to" value="/admin" />
        <input type="hidden" name="intent" value={item.hidden ? "restore" : "hide"} />
        <Button type="submit" size="sm" variant="outline">
          {item.hidden ? "Restore" : "Hide"}
        </Button>
      </form>
    );
  }
  if (item.kind === "skill") {
    return (
      <div className="flex shrink-0 gap-1.5">
        <Link
          href={`/admin/tools/new?skill=${item.id}`}
          className={buttonVariants({ size: "sm" })}
        >
          Review
        </Link>
        <form action={declineSkillAction}>
          <input type="hidden" name="id" value={item.id} />
          <Button type="submit" size="sm" variant="outline">
            Decline
          </Button>
        </form>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 gap-1.5">
      <form action={publishTestimonialAction}>
        <input type="hidden" name="id" value={item.id} />
        <Button type="submit" size="sm">
          Publish
        </Button>
      </form>
      <Link
        href={`/admin/testimonials/${item.id}`}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        Edit
      </Link>
    </div>
  );
}
