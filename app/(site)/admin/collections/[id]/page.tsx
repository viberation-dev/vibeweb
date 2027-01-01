import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { CollectionComposer } from "@/components/features/admin/CollectionComposer";
import { isSuperAdmin } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCollectionById } from "@/lib/queries/collections";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Edit collection" };

export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await requireStaff(`/admin/collections/${id}`);

  if (!z.uuid().safeParse(id).success) notFound();
  const collection = await getCollectionById(await createClient(), id);
  if (!collection) notFound();

  return (
    <CollectionComposer collection={collection} canManageTemplates={isSuperAdmin(staff.app_role)} />
  );
}
