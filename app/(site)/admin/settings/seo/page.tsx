import type { Metadata } from "next";

import { SeoWorkspace } from "@/components/features/admin/SeoWorkspace";
import { parseDesignTokens, resolveBrand } from "@/lib/design-tokens";
import { createClient } from "@/lib/integrations/supabase/server";
import { getSiteSettings } from "@/lib/queries/settings";
import { cachedSitemap } from "@/lib/sitemap";
import { siteUrl } from "@/lib/site-url";
import { requireSuperAdmin } from "@/lib/staff";
import { readSeoSettings } from "@/lib/validation/settings";

import { saveSeoAction } from "../actions";

export const metadata: Metadata = { title: "SEO & Indexing" };

/** Site settings, SEO & Indexing: what search engines and AI crawlers are told. */
export default async function SeoSettingsPage() {
  await requireSuperAdmin("/admin/settings/seo");

  const [settings, sitemapCount] = await Promise.all([
    createClient().then(getSiteSettings),
    // Only a number on a switch, so a failed count must not cost the page.
    cachedSitemap().then((entries) => entries.length, () => null),
  ]);
  const { name } = resolveBrand(parseDesignTokens(settings.design_tokens));

  return (
    <SeoWorkspace
      saved={readSeoSettings(settings.seo, name)}
      brandName={name}
      origin={siteUrl}
      sitemapCount={sitemapCount}
      action={saveSeoAction}
    />
  );
}
