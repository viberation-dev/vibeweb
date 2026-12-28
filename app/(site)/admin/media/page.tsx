import type { Metadata } from "next";

import { MediaLibrary } from "@/components/features/admin/MediaLibrary";
import type { MediaItem } from "@/components/features/admin/MediaParts";
import { createClient } from "@/lib/integrations/supabase/server";
import { findUses, mediaUrl, publicCollection, type FocalPoint, type MediaCollection } from "@/lib/media";
import type { PublicFile } from "@/lib/public-files";
import { listMedia, listMediaSources } from "@/lib/queries/media";
import { requireStaff } from "@/lib/staff";
import { mediaVariants } from "@/lib/validation/media";

export const metadata: Metadata = { title: "Media library" };

/** Uploads from the `media` bucket plus the files that ship in public/. */
export default async function AdminMediaPage() {
  await requireStaff("/admin/media");

  const client = await createClient();
  const [uploads, sources] = await Promise.all([listMedia(client), listMediaSources(client)]);
  const files: PublicFile[] = JSON.parse(process.env.PUBLIC_MEDIA_FILES ?? "[]");

  const items: MediaItem[] = [
    ...uploads.map((row) => ({
      id: row.id,
      builtIn: false,
      filename: row.filename,
      url: mediaUrl(row.path),
      type: row.path.split(".").pop()!.toUpperCase(),
      width: row.width,
      height: row.height,
      bytes: row.bytes,
      originalBytes: row.original_bytes,
      // Both are held to these values by check constraints.
      collection: row.collection as MediaCollection,
      focal: row.focal_point as FocalPoint,
      alt: row.alt,
      variants: mediaVariants.parse(row.variants),
      uses: findUses(`/${row.id}/`, sources),
    })),
    ...files.map((file) => ({
      id: file.path,
      builtIn: true,
      filename: file.path.split("/").pop()!,
      url: file.path,
      type: file.path.split(".").pop()!.toUpperCase(),
      width: null,
      height: null,
      bytes: file.bytes,
      originalBytes: file.bytes,
      collection: publicCollection(file.path),
      focal: "50% 50%" as const,
      alt: "",
      variants: [],
      uses: findUses(file.path, sources),
    })),
  ];

  return <MediaLibrary items={items} />;
}
