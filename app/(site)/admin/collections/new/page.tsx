import type { Metadata } from "next";

import { CollectionComposer } from "@/components/features/admin/CollectionComposer";
import { isSuperAdmin } from "@/lib/app-role";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New collection" };

export default async function NewCollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const staff = await requireStaff("/admin/collections/new");
  const { template } = await searchParams;
  return (
    <CollectionComposer
      collection={null}
      canManageTemplates={isSuperAdmin(staff.app_role)}
      template={template}
    />
  );
}
