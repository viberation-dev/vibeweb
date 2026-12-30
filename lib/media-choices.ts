import { mediaUrl } from "@/lib/media";
import type { DesignMediaName } from "@/lib/design-tokens";
import type { MediaAsset } from "@/lib/queries/media";
import { mediaVariants } from "@/lib/validation/media";

/** One upload as the picture picker offers it. */
export type PictureChoice = {
  id: string;
  filename: string;
  alt: string;
  width: number | null;
  height: number | null;
  thumb: string;
  /** The stored file each slot would use; absent when it does not suit that slot. */
  paths: Partial<Record<DesignMediaName, string>>;
};

/**
 * The library's photos. The share slot takes the 1200 × 630 JPEG copy made at
 * upload, because not every app that previews links reads WebP; a picture too
 * small to have one is not offered there.
 */
export function toPictureChoices(assets: readonly MediaAsset[]): PictureChoice[] {
  return assets
    .filter(({ width }) => width !== null)
    .filter(({ mime_type }) => mime_type.startsWith("image/"))
    .map((asset) => {
      const copies = mediaVariants.parse(asset.variants);
      const social = copies.find(({ kind }) => kind === "social")?.path;
      const small = copies.find(({ kind }) => kind === "small")?.path;
      return {
        id: asset.id,
        filename: asset.filename,
        alt: asset.alt,
        width: asset.width,
        height: asset.height,
        thumb: mediaUrl(small ?? asset.path),
        paths: { "tool-hero": asset.path, ...(social ? { "share-image": social } : {}) },
      };
    });
}
