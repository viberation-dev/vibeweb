import {
  IconCode,
  IconPalette,
  IconPuzzle,
  IconRocket,
  IconSpeakerphone,
  IconStack2,
  IconTerminal2,
  IconVideo,
} from "@tabler/icons-react";

import type { Collection } from "@/lib/queries/collections";

const BY_CATEGORY: Record<string, typeof IconStack2> = {
  starter: IconRocket,
  coding: IconTerminal2,
  growth: IconSpeakerphone,
  opensource: IconCode,
  design: IconPalette,
};

/** Where a category has two stacks that would otherwise look alike. */
const BY_SLUG: Record<string, typeof IconStack2> = {
  "mcp-context-powerups": IconPuzzle,
  "visual-launch-studio": IconVideo,
};

export function CollectionIcon({
  collection,
  className,
}: {
  collection: Pick<Collection, "slug" | "category">;
  className?: string;
}) {
  const Icon =
    BY_SLUG[collection.slug] ??
    BY_CATEGORY[collection.category ?? ""] ??
    IconStack2;
  return <Icon aria-hidden className={className} />;
}
