import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ContentComposer } from "@/components/features/admin/ContentComposer";
import { isSuperAdmin } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { getContentById } from "@/lib/queries/content";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Edit announcement" };

export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await requireStaff(`/admin/announcements/${id}`);

  const content = await getContentById(await createClient(), id);
  if (!content) notFound();
  if (content.type !== "announcement") redirect(`/admin/content/${id}`);

  return <ContentComposer content={content} announcement canManageTemplates={isSuperAdmin(staff.app_role)} />;
}
