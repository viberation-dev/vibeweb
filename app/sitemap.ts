import type { MetadataRoute } from "next";
import { notFound } from "next/navigation";

import { getSeoSettings } from "@/lib/queries/settings";
import { cachedSitemap } from "@/lib/sitemap";

// Rendered per request so the build never queries the database.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!(await getSeoSettings()).sitemap) notFound();
  return cachedSitemap();
}
