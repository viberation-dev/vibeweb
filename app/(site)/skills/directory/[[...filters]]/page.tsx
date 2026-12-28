import SkillsPage, { metadata } from "../../page";

/*
 * /skills with filters. next.config rewrites /skills?category=x here as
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

export default SkillsPage;
