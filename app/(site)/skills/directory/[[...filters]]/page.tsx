import { SkillsDirectory } from "@/components/features/skills/SkillsDirectory";
import { fromListingPath, SKILL_CACHED_FILTERS } from "@/lib/tools-url";

import { metadata } from "../../page";

/*
 * The cached /skills. next.config rewrites /skills?category=x here as
 * /skills/directory/category/x, so the browser keeps the /skills URL while
 * each filter set is rendered once and cached. Reading searchParams would
 * run a server function on every hit.
 */
export { metadata };
export const revalidate = 3600;

// None at build time; each filter set is rendered on its first request.
export function generateStaticParams(): { filters: string[] }[] {
  return [];
}

type Props = { params: Promise<{ filters?: string[] }> };

export default async function SkillsListingPage({ params }: Props) {
  return <SkillsDirectory params={fromListingPath(SKILL_CACHED_FILTERS, (await params).filters)} />;
}
