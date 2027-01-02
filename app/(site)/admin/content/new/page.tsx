import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ContentComposer } from "@/components/features/admin/ContentComposer";
import { isSuperAdmin } from "@/lib/app-role";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New article" };

export default async function NewContentPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; type?: string }>;
}) {
  const staff = await requireStaff("/admin/content/new");
  const { template, type } = await searchParams;
  // Where announcements were written before they had their own section.
  if (type === "announcement") redirect("/admin/announcements/new");
  return (
    <ContentComposer
      content={null}
      canManageTemplates={isSuperAdmin(staff.app_role)}
      template={template}
    />
  );
}
