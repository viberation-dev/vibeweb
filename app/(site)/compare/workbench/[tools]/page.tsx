import CompareIndexPage, { generateMetadata } from "../../page";

/*
 * /compare?tools=a,b. next.config rewrites it here, so the browser keeps the
 * /compare URL while each pick is rendered once and cached. Reading
 * searchParams would run a server function on every hit.
 */
export { generateMetadata };
export const revalidate = 3600;

// None at build time; each pick is rendered on its first request.
export function generateStaticParams(): { tools: string }[] {
  return [];
}

export default CompareIndexPage;
