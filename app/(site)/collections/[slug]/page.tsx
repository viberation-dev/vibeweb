import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CollectionDetail } from "@/components/features/collections/CollectionDetail";
import { collectionMetadata } from "@/lib/content-meta";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { getCollectionBySlug } from "@/lib/queries/collections";

type Props = { params: Promise<{ slug: string }> };

// The same for every reader, so cached and rebuilt hourly; admin saves clear
// it sooner. None are built ahead; each is rendered on its first request.
export const revalidate = 3600;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = createAnonClient();
  const collection = await getCollectionBySlug(supabase, slug);

  if (!collection) {
    return { title: "Collection not found" };
  }
  return collectionMetadata(collection);
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createAnonClient();
  const collection = await getCollectionBySlug(supabase, slug);
  if (!collection) notFound();

  return <CollectionDetail collection={collection} client={supabase} />;
}
