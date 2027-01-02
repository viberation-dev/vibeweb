import type { Metadata } from "next";

import { ContentComposer } from "@/components/features/admin/ContentComposer";
import { isSuperAdmin } from "@/lib/app-role";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New announcement" };

export default async function NewAnnouncementPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const staff = await requireStaff("/admin/announcements/new");
  const { template } = await searchParams;
  return (
    <ContentComposer
      content={null}
      canManageTemplates={isSuperAdmin(staff.app_role)}
      announcement
      template={template}
    />
  );
}
