import { unstable_cache } from "next/cache";

import type { SupabaseClient } from "@supabase/supabase-js";
import { parseTags } from "@/lib/tools-url";

import { publicCached } from "@/lib/queries/public-cache";

import { createAnonClient } from "@/lib/integrations/supabase/anon";

import type { RoleLevel } from "@/lib/role-level";
import { tiersFor, type PricingFilter } from "@/lib/tool-facts";
import type { ToolCategory } from "@/lib/tool-categories";
import {
  DEFAULT_TOOL_SORT,
  toolSortOrder,
  type ToolSort,
} from "@/lib/tool-sorts";
import type { Database, Tables, TablesInsert } from "@/types/supabase";

export type Tool = Tables<"tools">;
export type Tag = Tables<"tags">;

type Client = SupabaseClient<Database>;

export type ToolFilters = {
  category?: ToolCategory;
  /**
   * Audience tier (VIB-87). Tools with a null `best_for` are for everyone and
   * are always included — the filter narrows, it never hides the unstated
   * ones, which is the same rule content's roleLevel filter follows.
   */
  bestFor?: RoleLevel;
  /**
   * Tag *slugs*, not ids, comma-separated as in the URL (`react,testing`).
   * A tool must carry every one of them.
   */
  tag?: string;
  /** Use-case tag slug (`?use=`), e.g. `marketing-growth`. */
  use?: string;
  sort?: ToolSort;
  /** Free text, matched against the tools' own search_vector. */
  q?: string;
  /** Only tools staff ticked as an Editor's pick (VIB-182). */
  editorPick?: boolean;
  /** `free` or `paid` — see lib/tool-facts.ts for what each matches. */
  pricing?: PricingFilter;
  /** Only these tool ids: the reader's saved tools (`?saved=1`). */
  ids?: string[];
  /** 1-based. Values past the end return an empty page, not an error. */
  page?: number;
  pageSize?: number;
};

/** Cards per page. Divides evenly into the 2- and 3-column grids. */
export const TOOLS_PAGE_SIZE = 24;

export type ToolPage = {
  tools: Tool[];
  /** Total matching rows across all pages — what the pager counts with. */
  total: number;
  page: number;
  pageCount: number;
};

/**
 * One page of the directory, optionally narrowed by category and/or tag and
 * ordered by any of the TOOL_SORTS options.
 *
 * RLS on `tools` is public-read (migration 03), so this works signed out.
 */
export async function listTools(
  client: Client,
  filters: ToolFilters = {},
): Promise<ToolPage> {
  const pageSize = filters.pageSize ?? TOOLS_PAGE_SIZE;
  const page = Math.max(1, filters.page ?? 1);
  const from = (page - 1) * pageSize;

  const order = toolSortOrder(filters.sort ?? DEFAULT_TOOL_SORT);

  let query = client
    .from("tools")
    // count: "exact" rides along on the same request, so the pager costs no
    // extra round trip.
    .select("*", { count: "exact" })
    .order(order.column, { ascending: order.ascending })
    // Every sort column can tie — two tools added in the same seed, two with
    // 0 views. Postgres gives no stable order for ties, so rows could repeat
    // or vanish across pages. Breaking ties on the unique slug pins them.
    .order("slug", { ascending: true })
    .range(from, from + pageSize - 1);

  if (filters.category) {
    query = query.eq("category", filters.category);
  }

  if (filters.ids) {
    query = query.in("id", filters.ids);
  }
  if (filters.editorPick) {
    query = query.eq("editor_pick", true);
  }

  if (filters.bestFor) {
    query = query.or(`best_for.is.null,best_for.eq.${filters.bestFor}`);
  }

  if (filters.pricing) {
    /*
     * Reads pricing_tier, which is set on every row — not the `free-tier`
     * tag, which covered 7 of 10 Freemium tools and none of the 10 priced
     * "Open source" (VIB-88). The tier list is shared with the tool detail
     * rail so the filter and the fact cannot drift apart.
     */
    query = query.in("pricing_tier", [...tiersFor(filters.pricing)]);
  }

  if (filters.q) {
    /*
     * "Filter within tools" is scoped to this table, so it queries the
     * tools' own search_vector (VIB-47) rather than going through the
     * site-wide search adapter, which also spans content.
     *
     * websearch_to_tsquery parses visitor-shaped input — quoted phrases,
     * OR, a leading minus — without throwing on punctuation the way
     * plainto_tsquery's stricter cousins do.
     */
    query = query.textSearch("search_vector", filters.q, { type: "websearch" });
  }

  if (filters.tag) {
    // ponytail: tag filter costs a second round trip rather than a PostgREST
    // embedded !inner join, which the generated types infer badly. Fold it
    // into one query if the directory ever gets big enough to care.
    // One .in() per tag: PostgREST ANDs repeated filters on a column.
    const idLists = await Promise.all(
      parseTags(filters.tag).map((slug) => toolIdsWithTag(client, slug)),
    );
    for (const ids of idLists) query = query.in("id", ids);
  }

  if (filters.use) {
    query = query.in("id", await toolIdsWithTag(client, filters.use));
  }

  const { data, count, error } = await query;

  if (error) {
    /*
     * PostgREST answers 416 / PGRST103 when the range *starts* past the last
     * row — asking for page 9 of a 2-page result is an error, not an empty
     * body. A stale or hand-typed ?page= is a normal thing for a visitor to
     * arrive with, so it renders as an empty page rather than a 500.
     */
    if (error.code === "PGRST103") {
      return { tools: [], total: 0, page, pageCount: 1 };
    }
    throw new Error(`listTools: ${error.message}`);
  }

  const total = count ?? 0;
  return {
    tools: data,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Ids of every tool carrying `tagSlug`. Empty array when the tag is unknown. */
async function toolIdsWithTag(
  client: Client,
  tagSlug: string,
): Promise<string[]> {
  const { data, error } = await client
    .from("tool_tags")
    .select("tool_id, tags!inner(slug)")
    .eq("tags.slug", tagSlug);

  if (error) {
    throw new Error(`toolIdsWithTag(${tagSlug}): ${error.message}`);
  }
  return data.map((row) => row.tool_id);
}

/** One tool by its URL slug. Null when it does not exist. */
export async function getToolBySlug(
  client: Client,
  slug: string,
): Promise<Tool | null> {
  const { data, error } = await client
    .from("tools")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`getToolBySlug(${slug}): ${error.message}`);
  }
  return data;
}

/** Tags attached to one tool, alphabetical. */
export async function getToolTags(
  client: Client,
  toolId: string,
): Promise<Tag[]> {
  const { data, error } = await client
    .from("tool_tags")
    .select("tags!inner(id, kind, name, slug)")
    .eq("tool_id", toolId);

  if (error) {
    throw new Error(`getToolTags(${toolId}): ${error.message}`);
  }
  return data
    .map((row) => row.tags)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Tags for many tools at once, keyed by tool id.
 *
 * The directory grid needs a tag pill per card; calling getToolTags per tool
 * would be 24 round trips for one page. Tools with no tags are absent from
 * the map rather than present with an empty array — callers already have to
 * handle "not found" for a tool whose row vanished mid-render.
 */
export async function getToolTagsByIds(
  client: Client,
  toolIds: string[],
): Promise<Map<string, Tag[]>> {
  if (toolIds.length === 0) {
    return new Map();
  }

  const { data, error } = await client
    .from("tool_tags")
    .select("tool_id, tags!inner(id, kind, name, slug)")
    .in("tool_id", toolIds);

  if (error) {
    throw new Error(`getToolTagsByIds: ${error.message}`);
  }

  const byTool = new Map<string, Tag[]>();
  for (const row of data) {
    const list = byTool.get(row.tool_id) ?? [];
    list.push(row.tags);
    byTool.set(row.tool_id, list);
  }
  for (const list of byTool.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return byTool;
}

/**
 * Tools by id, for hydrating polymorphic references (bookmarks, history,
 * collection items) that carry only a target_id.
 *
 * Returned in no particular order — the caller already knows the order it
 * cares about, and re-sorting here would throw that away. Ids that no longer
 * exist are simply absent, which is how a deleted tool stops showing up in
 * someone's bookmarks.
 */
export async function getToolsByIds(
  client: Client,
  ids: string[],
): Promise<Tool[]> {
  if (ids.length === 0) {
    return [];
  }

  const { data, error } = await client.from("tools").select("*").in("id", ids);

  if (error) {
    throw new Error(`getToolsByIds: ${error.message}`);
  }
  return data;
}

/** Every tool's name, slug and link, to spot one that is already listed. */
export async function listToolLinkTargets(
  client: Client,
): Promise<Pick<Tool, "slug" | "name" | "outbound_url">[]> {
  const { data, error } = await client.from("tools").select("slug, name, outbound_url");

  if (error) {
    throw new Error(`listToolLinkTargets: ${error.message}`);
  }
  return data;
}

/** Every tool's slug and name, A to Z: the comparison's add and swap menus. */
export async function listToolOptions(
  client: Client,
): Promise<Pick<Tool, "slug" | "name">[]> {
  const { data, error } = await client
    .from("tools")
    .select("slug, name")
    .order("name");

  if (error) {
    throw new Error(`listToolOptions: ${error.message}`);
  }
  return data;
}

/** What the collection editor's tool menu needs. Category, because names repeat. */
export type ToolChoice = Pick<Tool, "id" | "name" | "category">;

export async function listToolChoices(client: Client): Promise<ToolChoice[]> {
  const { data, error } = await client.from("tools").select("id, name, category").order("name");

  if (error) {
    throw new Error(`listToolChoices: ${error.message}`);
  }
  return data;
}

/** Tools by slug, in no particular order; unknown slugs are simply absent. */
export async function getToolsBySlugs(
  client: Client,
  slugs: string[],
): Promise<Tool[]> {
  if (slugs.length === 0) {
    return [];
  }

  const { data, error } = await client
    .from("tools")
    .select("*")
    .in("slug", slugs);

  if (error) {
    throw new Error(`getToolsBySlugs: ${error.message}`);
  }
  return data;
}

/**
 * Every tool, most recently edited first — the staff editor's list.
 *
 * Separate from listTools() rather than another filter on it: that function
 * is the public directory, paginated and sorted for browsing, and the editor
 * wants the whole table in the order it was last touched.
 */
export async function listAllTools(client: Client): Promise<Tool[]> {
  const { data, error } = await client
    .from("tools")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`listAllTools: ${error.message}`);
  }
  return data;
}

/**
 * How many tools actually carry an affiliate link.
 *
 * The footer's "Some links may be affiliate links" line is derived from this
 * rather than hardcoded. As of 2026-09-11 the answer is 0: affiliate
 * programmes require a live site with real content before they approve an
 * application, so the /go redirect and the disclosure page are plumbing built
 * ahead of relationships that do not exist yet.
 *
 * Deriving it means the claim appears by itself the day the first affiliate
 * link is flagged, and cannot be left asserting something untrue in the
 * meantime — which is exactly the kind of promise nobody remembers to go back
 * and make honest.
 */
export async function countAffiliateTools(client: Client): Promise<number> {
  const { count, error } = await client
    .from("tools")
    .select("id", { count: "exact", head: true })
    .eq("is_affiliate", true);

  if (error) {
    throw new Error(`countAffiliateTools: ${error.message}`);
  }
  return count ?? 0;
}

/**
 * The footer reads this on every page view, so it is cached for a day
 * instead of costing a query per request. The count is public and identical
 * for everyone, hence the session-less client.
 *
 * Every page reads it through the layout, so its lifetime caps every page's
 * cache: at an hour, static pages such as /terms re-rendered on most visits.
 *
 * ponytail: a newly flagged affiliate tool shows in the footer up to a day
 * late on pages the tool editor's revalidatePath does not reach; add a
 * revalidateTag on that save if that matters.
 */
export const countAffiliateToolsCached = unstable_cache(
  () => countAffiliateTools(createAnonClient()),
  ["affiliate-tool-count"],
  { revalidate: 60 * 60 * 24 },
);

/** One tool by id, for the editor. Null when it does not exist. */
export async function getToolById(
  client: Client,
  id: string,
): Promise<Tool | null> {
  const { data, error } = await client
    .from("tools")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`getToolById(${id}): ${error.message}`);
  }
  return data;
}

/**
 * The editable half of a tool row.
 *
 * `view_count` and `bookmark_count` are absent on purpose — they are owned by
 * increment_tool_views() and the sync_tool_bookmark_count() trigger, and a
 * hand-edited value would be overwritten by the next visitor anyway.
 * `search_vector` is generated, and `comparison_ready` is a v2.0 flag nothing
 * reads yet.
 */
export type ToolWrite = Pick<
  TablesInsert<"tools">,
  | "name"
  | "slug"
  | "category"
  | "tagline"
  | "description"
  | "pricing_tier"
  | "platform"
  | "best_for"
  | "outbound_url"
  | "is_affiliate"
  | "editor_pick"
  | "badge"
  | "openrouter_family"
  | "openrouter_id"
  | "model_best_for"
  | "skills_sh_source"
  | "github_repo"
  | "skill_category"
  | "skill_agents_excluded"
> &
  Partial<Pick<TablesInsert<"tools">, "description_html" | "revised_at" | "revision_note">>;

export async function createTool(
  client: Client,
  values: ToolWrite,
): Promise<Tool> {
  const { data, error } = await client
    .from("tools")
    .insert(values)
    .select("*")
    .single();

  if (error) {
    throw new Error(`createTool(${values.slug}): ${error.message}`);
  }
  return data;
}

/** Staff only, by RLS. Takes back a listing that was only just made. */
export async function deleteTool(client: Client, id: string): Promise<void> {
  const { error } = await client.from("tools").delete().eq("id", id);
  if (error) throw new Error(`deleteTool: ${error.message}`);
}

export async function updateTool(
  client: Client,
  id: string,
  values: ToolWrite,
): Promise<Tool> {
  const { data, error } = await client
    .from("tools")
    // Same as updateContent: no `updated_at` trigger on this table, so an
    // edit would otherwise keep its original timestamp.
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`updateTool(${id}): ${error.message}`);
  }
  return data;
}

/**
 * Tools ordered for the What's new stream (VIB-230): whichever is later of
 * when it was added and when it was last revised.
 *
 * `surfaced_at` is a generated column so this can be an `.order()` — see the
 * migration's comment on why the expression could not live here.
 */
export async function listToolsSurfaced(
  client: Client,
  limit: number,
): Promise<Tool[]> {
  const { data, error } = await client
    .from("tools")
    .select("*")
    .not("surfaced_at", "is", null)
    .order("surfaced_at", { ascending: false })
    // Ties need a stable second key or rows repeat across pages.
    .order("slug", { ascending: true })
    .limit(limit);

  if (error)
    throw new Error(`listToolsSurfaced: ${error.message}`, { cause: error });
  return data ?? [];
}

/**
 * How many tools sit under each category and use case, for the directory's
 * filter menu. Whole-directory counts, whatever else is filtered, so one
 * cached entry serves every page. Keyed by category value and tag slug.
 */
export async function countToolsByFilter(client: Client): Promise<{
  total: number;
  categories: Record<string, number>;
  useCases: Record<string, number>;
}> {
  const { data, error } = await client
    .from("tools")
    .select("category, tool_tags(tags!inner(slug, kind))")
    .eq("tool_tags.tags.kind", "use_case");

  if (error) throw new Error(`countToolsByFilter: ${error.message}`);

  const categories: Record<string, number> = {};
  const useCases: Record<string, number> = {};
  for (const { category, tool_tags } of data) {
    categories[category] = (categories[category] ?? 0) + 1;
    for (const { tags } of tool_tags) {
      useCases[tags.slug] = (useCases[tags.slug] ?? 0) + 1;
    }
  }
  return { total: data.length, categories, useCases };
}

export const countToolsByFilterCached = publicCached(
  "countToolsByFilter",
  countToolsByFilter,
);

/** listTools for the public directory, cached; see publicCached. */
export const listToolsCached = publicCached("listTools", listTools);

const toolTagEntries = publicCached(
  "toolTagsByIds",
  async (client, toolIds: string[]) => [
    ...(await getToolTagsByIds(client, toolIds)),
  ],
);

/** getToolTagsByIds for the public directory, cached; see publicCached. */
export async function getToolTagsByIdsCached(
  toolIds: string[],
): Promise<Map<string, Tag[]>> {
  return new Map(await toolTagEntries(toolIds));
}

/**
 * Replace a tool's use cases with `tagIds`. Other tag kinds are untouched.
 *
 * `useCaseIds` is every use case there is, so the delete can be limited to
 * them: PostgREST cannot filter a delete on the joined tag's kind. Two
 * statements, not one transaction; a failure between them leaves the tool
 * with fewer use cases, and saving again repairs it.
 */
export async function setToolUseCases(
  client: Client,
  toolId: string,
  tagIds: string[],
  useCaseIds: string[],
): Promise<void> {
  const dropped = useCaseIds.filter((id) => !tagIds.includes(id));
  if (dropped.length) {
    const { error } = await client
      .from("tool_tags")
      .delete()
      .eq("tool_id", toolId)
      .in("tag_id", dropped);
    if (error) {
      throw new Error(`setToolUseCases(${toolId}): ${error.message}`);
    }
  }
  if (tagIds.length) {
    const { error } = await client.from("tool_tags").upsert(
      tagIds.map((tag_id) => ({ tool_id: toolId, tag_id })),
      { onConflict: "tool_id,tag_id", ignoreDuplicates: true },
    );
    if (error) {
      throw new Error(`setToolUseCases(${toolId}): ${error.message}`);
    }
  }
}
