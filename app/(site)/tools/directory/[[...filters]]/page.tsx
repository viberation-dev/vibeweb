import type { Metadata } from "next";

import {
  ToolsDirectory,
  toolsMetadata,
} from "@/components/features/tools/ToolsDirectory";
import { fromToolsListingPath } from "@/lib/tools-url";

/*
 * The cached /tools. next.config rewrites /tools?category=ides&page=2 here
 * as /tools/directory/category/ides/page/2 (see toolsListingRewrites), so
 * the browser keeps the /tools URL and each filter combination is rendered
 * once, then served from the cache for 5 minutes. Reading searchParams would make every hit
 * run a server function, which is what this route exists to avoid.
 *
 * It sits under /tools so the admin's revalidatePath("/tools", "layout")
 * clears it along with the rest of the directory.
 */
export const revalidate = 300;

// No keys at build time; each one is rendered on its first request.
export function generateStaticParams(): { filters: string[] }[] {
  return [];
}

type Props = { params: Promise<{ filters?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return toolsMetadata(fromToolsListingPath((await params).filters));
}

export default async function ToolsListingPage({ params }: Props) {
  return <ToolsDirectory params={fromToolsListingPath((await params).filters)} />;
}
