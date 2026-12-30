import type { Metadata } from "next";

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
  return (
    <ContentComposer
      content={null}
      canManageTemplates={isSuperAdmin(staff.app_role)}
      announcement={type === "announcement"}
      template={template}
    />
  );
}
