import type { SupabaseClient } from "@supabase/supabase-js";

import { publicCached } from "@/lib/queries/public-cache";
import { unstable_cache } from "next/cache";

import {
  parseDesignTokens,
  resolveBrand,
  type DesignState,
  type DesignTokens,
} from "@/lib/design-tokens";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import type { SeoSettings } from "@/lib/seo-settings";
import { DEFAULT_BADGE_SETTINGS } from "@/lib/tool-badges";
import { readSeoSettings } from "@/lib/validation/settings";
import type { Database, Tables } from "@/types/supabase";

export type SiteSettings = Tables<"site_settings">;

type Client = SupabaseClient<Database>;

/**
 * The single settings row (VIB-187).
 *
 * Read on every surface that renders a tool card, so it must never be the
 * thing that takes the page down: a missing row or a failed read falls back
 * to the defaults, which are the same values the column defaults are. The
 * failure mode is a page with no badges, not a page with no tools.
 *
 * `maybeSingle` rather than `single` for the same reason — zero rows is a
 * fallback, not an error.
 */
export async function getSiteSettings(client: Client): Promise<SiteSettings> {
  const { data, error } = await client.from("site_settings").select("*").maybeSingle();

  if (error || !data) {
    return {
      id: true,
      updated_at: new Date(0).toISOString(),
      design_tokens: {},
      design_token_defaults: {},
      ad_slots: {},
      seo: {},
      ...DEFAULT_BADGE_SETTINGS,
    };
  }
  return data;
}

/**
 * Staff-only, enforced by the `site_settings_write` policy rather than here.
 * The row is created by its migration and there is exactly one, so this is an
 * update on the fixed key and never an upsert.
 */
export async function updateSiteSettings(
  client: Client,
  values: Partial<Omit<SiteSettings, "id" | "updated_at">>,
): Promise<void> {
  const { error } = await client
    .from("site_settings")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", true);

  if (error) {
    throw new Error(`updateSiteSettings: ${error.message}`);
  }
}

export const DESIGN_TOKENS_TAG = "design-tokens";

/*
 * Throws on a failed read instead of returning the fallback, because
 * unstable_cache does not store a throw: caching "no overrides" would paint
 * the stock colours for an hour after one bad request.
 */
const cachedDesignTokens = unstable_cache(
  async (): Promise<DesignTokens> => {
    const { data, error } = await createAnonClient()
      .from("site_settings")
      .select("design_tokens")
      .maybeSingle();

    if (error) throw new Error(`getDesignTokens: ${error.message}`);
    return parseDesignTokens(data?.design_tokens);
  },
  [DESIGN_TOKENS_TAG],
  { tags: [DESIGN_TOKENS_TAG], revalidate: 60 * 60 * 24 },
);

/**
 * The design token overrides (VIB-246), for the root layout.
 *
 * Read on every page, identical for every visitor, so it is cached through
 * the session-less client and dropped by tag when staff save. A failed read
 * is the stock design, never a broken page.
 */
export async function getDesignTokens(): Promise<DesignTokens> {
  try {
    return await cachedDesignTokens();
  } catch {
    return {};
  }
}

export const SEO_SETTINGS_TAG = "seo-settings";

// Throws on a failed read for the same reason as cachedDesignTokens.
const cachedSeo = unstable_cache(
  async () => {
    const { data, error } = await createAnonClient()
      .from("site_settings")
      .select("seo")
      .maybeSingle();

    if (error) throw new Error(`getSeoSettings: ${error.message}`);
    return data?.seo ?? {};
  },
  [SEO_SETTINGS_TAG],
  { tags: [SEO_SETTINGS_TAG], revalidate: 60 * 60 * 24 },
);

/** The SEO settings in force, cached like getDesignTokens. A failed read is the defaults. */
export async function getSeoSettings(): Promise<SeoSettings> {
  const [stored, tokens] = await Promise.all([cachedSeo().catch(() => ({})), getDesignTokens()]);
  return readSeoSettings(stored, resolveBrand(tokens).name);
}

export type DesignHistoryEntry = Tables<"design_token_history">;

/** The most recent design changes, newest first (VIB-247). Staff only, by RLS. */
export async function listDesignHistory(
  client: Client,
  limit = 20,
): Promise<DesignHistoryEntry[]> {
  const { data, error } = await client
    .from("design_token_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`listDesignHistory: ${error.message}`);
  }
  return data;
}

/** One history row, for restoring. Null when it does not exist. */
export async function getDesignHistoryEntry(
  client: Client,
  id: number,
): Promise<DesignHistoryEntry | null> {
  const { data, error } = await client
    .from("design_token_history")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`getDesignHistoryEntry: ${error.message}`);
  }
  return data;
}

export async function insertDesignHistory(
  client: Client,
  entry: DesignState & { actor_name: string; summary: string },
): Promise<void> {
  const { error } = await client.from("design_token_history").insert(entry);

  if (error) {
    throw new Error(`insertDesignHistory: ${error.message}`);
  }
}

export type SeoHistoryEntry = Tables<"seo_settings_history">;

/** The most recent SEO changes, newest first. Super admin only, by RLS. */
export async function listSeoHistory(client: Client, limit = 20): Promise<SeoHistoryEntry[]> {
  const { data, error } = await client
    .from("seo_settings_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`listSeoHistory: ${error.message}`);
  return data;
}

/** One SEO history row, for restoring. Null when it does not exist. */
export async function getSeoHistoryEntry(
  client: Client,
  id: number,
): Promise<SeoHistoryEntry | null> {
  const { data, error } = await client
    .from("seo_settings_history")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`getSeoHistoryEntry: ${error.message}`);
  return data;
}

export async function insertSeoHistory(
  client: Client,
  entry: Pick<SeoHistoryEntry, "seo" | "actor_name" | "summary">,
): Promise<void> {
  const { error } = await client.from("seo_settings_history").insert(entry);
  if (error) throw new Error(`insertSeoHistory: ${error.message}`);
}

/** getSiteSettings for public pages, cached; see publicCached. */
export const getSiteSettingsCached = publicCached("getSiteSettings", getSiteSettings);
