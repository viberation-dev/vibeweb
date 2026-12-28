"use client";

import { IconBookmark } from "@tabler/icons-react";

import { toggleBookmarkAction } from "@/app/(site)/account/bookmarks/actions";
import { useSaved } from "@/components/features/bookmarks/BookmarksProvider";
import { pillClass } from "@/components/features/resource/pill";
import { Button } from "@/components/ui/button";
import type { BookmarkTarget } from "@/lib/queries/bookmarks";
import { cn } from "@/lib/utils";

type Props = BookmarkTarget & {
  /**
   * Whether it is bookmarked right now — decides which way the toggle flips.
   * Leave it out on a cached listing and a BookmarksProvider supplies it.
   */
  bookmarked?: boolean;
  /** Path to come back to after a signed-out visitor logs in. */
  returnTo: string;
  /**
   * The model's name, for a model bookmark on a family page (VIB-113). That
   * page has two Save buttons, so this one reads "Save model" and screen
   * readers hear which model.
   */
  modelName?: string;
  /**
   * A round icon-only toggle for a card's corner (2026-12 listing redesign).
   * The label stays for screen readers, with `itemName` so a grid of them
   * does not read as twenty identical "Save" buttons.
   */
  iconOnly?: boolean;
  /** The article header's small pill, with this as its unsaved label. */
  pillLabel?: string;
  itemName?: string;
};

/**
 * Save / unsave one item.
 *
 * A plain form posting to a Server Action, so it still works before
 * JavaScript loads. It is a client component only so a cached listing can
 * fill in the saved state from BookmarksProvider. Signed-out visitors get
 * bounced to /login and land back here — clicking it is how a lot of people
 * discover accounts exist.
 */
export function BookmarkButton({
  targetType,
  targetId,
  modelId,
  bookmarked: given,
  returnTo,
  modelName,
  iconOnly,
  itemName,
  pillLabel,
}: Props) {
  const saved = useSaved();
  const bookmarked = given ?? saved?.has(targetId, modelId) ?? false;
  const label = modelName
    ? bookmarked
      ? "Model saved"
      : "Save model"
    : bookmarked
      ? "Saved"
      : (pillLabel ?? "Save");

  return (
    <form
      action={toggleBookmarkAction}
      onSubmit={given === undefined ? () => saved?.toggle(targetId, modelId) : undefined}
      // Design & Style can hide it on cards. Where it is the only way to
      // unsave, the page sets --card-bookmark back to block.
      className={iconOnly ? "[display:var(--card-bookmark)]" : undefined}
    >
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      {modelId ? <input type="hidden" name="model_id" value={modelId} /> : null}
      <input type="hidden" name="return_to" value={returnTo} />
      <input
        type="hidden"
        name="intent"
        value={bookmarked ? "remove" : "add"}
      />
      {pillLabel ? (
        <button type="submit" aria-pressed={bookmarked} className={cn(pillClass, "w-full")}>
          <IconBookmark aria-hidden className={cn("size-4", bookmarked && "text-primary fill-current")} />
          {label}
        </button>
      ) : iconOnly ? (
        <Button
          type="submit"
          variant="ghost"
          size="icon-sm"
          aria-pressed={bookmarked}
          className={
            bookmarked
              ? "text-primary bg-primary/10 rounded-chip"
              : "text-muted-foreground rounded-chip"
          }
        >
          <IconBookmark
            aria-hidden
            className={bookmarked ? "fill-current" : undefined}
          />
          <span className="sr-only">
            {label}
            {itemName ? `: ${itemName}` : null}
          </span>
        </Button>
      ) : (
        <Button type="submit" variant={bookmarked ? "secondary" : "outline"}>
          <IconBookmark
            aria-hidden
            className={bookmarked ? "fill-current" : undefined}
          />
          {label}
          {modelName ? <span className="sr-only">: {modelName}</span> : null}
        </Button>
      )}
    </form>
  );
}
