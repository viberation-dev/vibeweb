import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { CollectionDetail } from "@/components/features/collections/CollectionDetail";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCollectionById } from "@/lib/queries/collections";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Preview" };

/** A collection as visitors will see it, drafts included: the public page 404s on a draft. */
export default async function PreviewCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaff(`/admin/collections/${id}/preview`);

  if (!z.uuid().safeParse(id).success) notFound();
  const client = await createClient();
  const collection = await getCollectionById(client, id);
  if (!collection) notFound();
  const live = collection.status === "published";

  return (
    <>
      <p className="bg-primary/10 text-primary-ink border-b px-4 py-2 text-center text-sm">
        {live ? "Preview of the published collection. " : "Draft preview. Only staff can see this. "}
        <Link href={`/admin/collections/${collection.id}`} className="font-medium underline">
          Edit
        </Link>
        {live ? (
          <>
            {" · "}
            <Link href={`/collections/${collection.slug}`} className="font-medium underline">
              Open the live page
            </Link>
          </>
        ) : null}
      </p>
      <CollectionDetail collection={collection} client={client} />
    </>
  );
}
