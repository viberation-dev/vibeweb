import type { Metadata } from "next";

import {
  ToolsDirectory,
  toolsMetadata,
  type ToolsParams,
} from "@/components/features/tools/ToolsDirectory";

/*
 * /tools with a search (`q`) renders here, per request. Every other /tools
 * URL is rewritten by middleware to ./directory/[key], which is cached.
 */
type Props = { searchParams: Promise<ToolsParams> };

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  return toolsMetadata(await searchParams);
}

export default async function ToolsPage({ searchParams }: Props) {
  return <ToolsDirectory params={await searchParams} />;
}
