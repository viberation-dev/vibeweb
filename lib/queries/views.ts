import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/supabase";

type Client = SupabaseClient<Database>;

// View counters, apart from the tools and content queries so the browser can
// import them without pulling in next/cache.

/**
 * Bump a tool's view counter.
 *
 * Goes through a security-definer function because `tools` is staff-write
 * under RLS — the function is the one narrow hole, and it can only ever
 * add 1 to view_count on an existing row.
 *
 * Deliberately does not throw: a failed counter must never take down the
 * page the visitor actually asked for.
 */
export async function incrementToolViews(
  client: Client,
  slug: string,
): Promise<void> {
  const { error } = await client.rpc("increment_tool_views", {
    tool_slug: slug,
  });

  if (error) {
    console.error(`incrementToolViews(${slug}): ${error.message}`);
  }
}

/**
 * Bump an article's view counter (VIB-86).
 *
 * Goes through a security-definer function for the same reason tools does:
 * `content` is staff-write under RLS, so a signed-out reader cannot update
 * the row. The function is the one narrow hole, and it only ever adds 1 to
 * view_count on a *published* row.
 */
export async function incrementContentViews(
  client: Client,
  slug: string,
): Promise<void> {
  const { error } = await client.rpc("increment_content_views", {
    content_slug: slug,
  });

  if (error) {
    throw new Error(`incrementContentViews(${slug}): ${error.message}`);
  }
}
