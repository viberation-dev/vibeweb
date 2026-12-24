import type { Metadata } from "next";

import { SeoWorkspace } from "@/components/features/admin/SeoWorkspace";
import { SettingsHistory } from "@/components/features/admin/SettingsHistory";
import { parseDesignTokens, resolveBrand } from "@/lib/design-tokens";
import { createClient } from "@/lib/integrations/supabase/server";
import { getSiteSettings, listSeoHistory } from "@/lib/queries/settings";
import { NOINDEX_WARNING, isIndexed } from "@/lib/seo-settings";
import { cachedSitemap } from "@/lib/sitemap";
import { siteUrl } from "@/lib/site-url";
import { requireSuperAdmin } from "@/lib/staff";
import { readSeoSettings } from "@/lib/validation/settings";

import { restoreSeoAction, saveSeoAction } from "../actions";

export const metadata: Metadata = { title: "SEO & Indexing" };

/** Site settings, SEO & Indexing: what search engines and AI crawlers are told. */
export default async function SeoSettingsPage() {
  await requireSuperAdmin("/admin/settings/seo");

  const client = await createClient();
  const [settings, history, sitemapCount] = await Promise.all([
    getSiteSettings(client),
    listSeoHistory(client),
    // Only a number on a switch, so a failed count must not cost the page.
    cachedSitemap().then((entries) => entries.length, () => null),
  ]);
  const { name } = resolveBrand(parseDesignTokens(settings.design_tokens));
  const saved = readSeoSettings(settings.seo, name);

  return (
    <SeoWorkspace
      saved={saved}
      brandName={name}
      origin={siteUrl}
      sitemapCount={sitemapCount}
      action={saveSeoAction}
      history={
        <SettingsHistory
          title="SEO history"
          description="Every saved change to these settings. Restore returns the site to how that change left it."
          entries={history.map((entry) => ({
            ...entry,
            warning:
              isIndexed(saved.robots) && !isIndexed(readSeoSettings(entry.seo, name).robots)
                ? NOINDEX_WARNING
                : undefined,
          }))}
          restoreAction={restoreSeoAction}
        />
      }
    />
  );
}
