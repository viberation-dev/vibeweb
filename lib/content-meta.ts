import type { Metadata } from "next";

import { resolveBrand } from "@/lib/design-tokens";
import type { Collection } from "@/lib/queries/collections";
import type { Content } from "@/lib/queries/content";
import { getDesignTokens } from "@/lib/queries/settings";
import { plainSummary } from "@/lib/structured-data";

/** Title, description, robots and social card for one article, on /learn or /blog. */
export function contentMetadata(item: Content): Promise<Metadata> {
  return pageMetadata(item, {
    description: plainSummary(item.body),
    // A course page only points at someone else's course: useful here, thin in search.
    noindex: item.noindex || item.type === "course_link",
  });
}

/** The same for a collection. */
export function collectionMetadata(collection: Collection): Promise<Metadata> {
  return pageMetadata(collection, {
    description: collection.description ?? undefined,
    noindex: collection.noindex,
  });
}

async function pageMetadata(
  item: Pick<Content, "title" | "cover_image" | "cover_alt" | "seo_title" | "seo_description">,
  { description, noindex }: { description: string | undefined; noindex: boolean },
): Promise<Metadata> {
  // Social sites do not draw SVG, so an SVG cover keeps the site's own card.
  const card = item.cover_image && !item.cover_image.endsWith(".svg") ? item.cover_image : null;
  return {
    // Typed in full by staff, so the site's title template is not added.
    title: item.seo_title ? { absolute: item.seo_title } : item.title,
    description: item.seo_description ?? description,
    ...(noindex ? { robots: { index: false } } : {}),
    // Replaces the root layout's whole openGraph object, so it repeats the site name.
    ...(card
      ? {
          openGraph: {
            type: "article" as const,
            siteName: resolveBrand(await getDesignTokens()).name,
            images: [{ url: card, alt: item.cover_alt }],
          },
          // Without its own image, X would keep the site's default card.
          twitter: { card: "summary_large_image" as const, images: [card] },
        }
      : {}),
  };
}
