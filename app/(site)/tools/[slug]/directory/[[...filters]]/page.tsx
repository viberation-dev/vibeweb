import ToolPage, { generateMetadata } from "../../page";

/*
 * A tool page with a model pick. next.config rewrites /tools/x?model=y here
 * as /tools/x/directory/model/y, so the browser keeps the /tools/x URL while
 * each pick is rendered once and cached.
 */
export { generateMetadata };
export const revalidate = 3600;

// None at build time; each pick is rendered on its first request.
export function generateStaticParams(): { filters: string[] }[] {
  return [];
}

export default ToolPage;
