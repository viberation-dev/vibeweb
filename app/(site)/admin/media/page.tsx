import type { Metadata } from "next";

import { MediaLibrary } from "@/components/features/admin/MediaLibrary";
import { createClient } from "@/lib/integrations/supabase/server";
import { loadMediaItems } from "@/lib/media-items";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Media library" };

/** Uploads from the `media` bucket plus the files that ship in public/. */
export default async function AdminMediaPage() {
  await requireStaff("/admin/media");

  return <MediaLibrary items={await loadMediaItems(await createClient())} />;
}
