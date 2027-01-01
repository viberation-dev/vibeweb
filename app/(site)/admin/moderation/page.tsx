import type { Metadata } from "next";

import { ModerationListing } from "@/components/features/admin/ModerationListing";
import { ModerationShell } from "@/components/features/admin/ModerationShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { queueFrom } from "@/lib/moderation";
import { listModerationItems } from "@/lib/queries/moderation";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Moderation" };

/** Submissions, comments and testimonials in one list. */
export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ queue?: string | string[] }>;
}) {
  await requireStaff("/admin/moderation");

  const [{ queue }, items] = await Promise.all([
    searchParams,
    listModerationItems(await createClient()),
  ]);
  const initialQueue = queueFrom(queue);

  return (
    <ModerationShell items={items}>
      {/* Keyed, so following a ?queue= link from this same page applies it. */}
      <ModerationListing key={initialQueue} items={items} initialQueue={initialQueue} />
    </ModerationShell>
  );
}
