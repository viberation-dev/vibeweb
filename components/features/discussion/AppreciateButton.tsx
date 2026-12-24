import { IconHeart } from "@tabler/icons-react";

import { toggleAppreciationAction } from "@/app/(site)/discussion-actions";
import type { AppreciationTarget } from "@/lib/queries/appreciations";
import { cn } from "@/lib/utils";

/**
 * "Appreciate this" — a count and a toggle (VIB-199).
 *
 * A form posting to a Server Action, not a client component: it works with no
 * JavaScript, ships no client bundle, and a signed-out reader is sent to sign
 * in and lands back here, which is how a lot of people discover accounts
 * exist. The same reasoning BookmarkButton records.
 *
 * The count shown is the real one from the database, not an optimistic
 * guess — a number that jumps and then corrects itself is worse than one
 * that waits for the round trip it is reporting.
 */
export function AppreciateButton({
  target,
  count,
  mine,
  returnTo,
  variant = "full",
}: {
  target: AppreciationTarget;
  count: number;
  mine: boolean;
  returnTo: string;
  /** "full" ends an article; "pill" is the walkthrough action bar's. */
  variant?: "full" | "pill";
}) {
  const pill = variant === "pill";

  return (
    <form action={toggleAppreciationAction}>
      <input type="hidden" name="target_type" value={target.targetType} />
      <input type="hidden" name="target_id" value={target.targetId} />
      <input type="hidden" name="return_to" value={returnTo} />
      <input type="hidden" name="intent" value={mine ? "remove" : "add"} />
      <button
        type="submit"
        aria-pressed={mine}
        className={cn(
          "hover:border-primary focus-visible:ring-ring inline-flex cursor-pointer items-center gap-1.5 rounded-chip border text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:outline-none",
          pill ? "bg-muted px-3 py-1.5" : "bg-card px-4 py-2",
          mine && "bg-highlight border-highlight text-highlight-foreground",
        )}
      >
        <IconHeart
          aria-hidden
          className={cn(pill ? "size-4" : "size-[18px]", mine && "fill-current")}
        />
        <span>{mine ? "Thanks!" : "Appreciate this"}</span>
        <span className={cn("tabular-nums", !pill && "font-mono", !mine && "text-primary")}>
          {count}
        </span>
        <span className="sr-only">
          {mine ? "Remove your appreciation" : "Appreciate this"}
        </span>
      </button>
    </form>
  );
}
