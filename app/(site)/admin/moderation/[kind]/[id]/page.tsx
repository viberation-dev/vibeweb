import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModerationInspector } from "@/components/features/admin/ModerationInspector";
import { ModerationShell } from "@/components/features/admin/ModerationShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { listModerationItems } from "@/lib/queries/moderation";
import { requireStaff } from "@/lib/staff";
import { timeAgo } from "@/lib/time-ago";

export const metadata: Metadata = { title: "Inspector Studio" };

/** One submission, comment or testimonial, opened from the moderation list. */
export default async function ModerationItemPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  await requireStaff("/admin/moderation");

  // The figures above the inspector need the whole list anyway.
  const items = await listModerationItems(await createClient());
  const item = items.find((entry) => entry.kind === kind && entry.id === id);
  if (!item) notFound();

  return (
    <ModerationShell items={items} open={item}>
      <ModerationInspector key={`${item.id}-${item.at}`} item={item} when={timeAgo(item.at)} />
    </ModerationShell>
  );
}
