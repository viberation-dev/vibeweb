import BlogPage, { metadata } from "../../page";

/*
 * Pages 2 and up of /blog, where the pager links. next.config rewrites the
 * older /blog?page=2 links here too. Each page is rendered once and cached.
 * Reading searchParams would run a server function on every hit.
 */
export { metadata };
export const revalidate = 3600;

// None at build time; each page is rendered on its first request.
export function generateStaticParams(): { page: string }[] {
  return [];
}

export default BlogPage;
