import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ContentComposer } from "@/components/features/admin/ContentComposer";
import { isSuperAdmin } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { getContentById } from "@/lib/queries/content";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Edit article" };

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await requireStaff(`/admin/content/${id}`);

  const content = await getContentById(await createClient(), id);
  if (!content) notFound();
  // Links to a row by id (recent edits, media uses, previews) all come through here.
  if (content.type === "announcement") redirect(`/admin/announcements/${id}`);

  return <ContentComposer content={content} canManageTemplates={isSuperAdmin(staff.app_role)} />;
}
