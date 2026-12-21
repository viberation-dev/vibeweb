import type { SupabaseClient } from "@supabase/supabase-js";

import { publicCached } from "@/lib/queries/public-cache";

import type { Database, Enums, Tables } from "@/types/supabase";

export type Tag = Tables<"tags">;

type Client = SupabaseClient<Database>;

/**
 * Tags of one kind, alphabetical. Public-read per migration 03.
 *
 * Defaults to `facet` — the filterable topics. Filter bars and chip rows
 * want those and only those: `free-tier` and `open-source` are assertions
 * about a product (`pricing`), and `beginner-friendly` describes an audience,
 * so offering them as filters mixes three different questions into one row
 * of chips. Pass a kind explicitly to get the others.
 *
 * Callers that genuinely want everything a tool carries — the tool detail
 * header pills, for instance — should read the tool's own tags rather than
 * this list.
 */
export async function listTags(
  client: Client,
  kind: Enums<"tag_kind"> | "all" = "facet",
): Promise<Tag[]> {
  let query = client.from("tags").select("*").order("name");
  if (kind !== "all") {
    query = query.eq("kind", kind);
  }
  const { data, error } = await query;

  if (error) {
    throw new Error(`listTags: ${error.message}`);
  }
  return data;
}

/**
 * Facet tags carried by at least one tool (in `category`, when given), most
 * used first, then alphabetical.
 *
 * The directory's chip row (VIB-141). Hosting brought tags like `vps` and
 * `nextjs` that mean nothing on the Skills or Models page, and a chip that
 * filters the list down to zero is a dead end. Ordered by use since VIB-179,
 * so the one line of chips shown before "more" is the useful line.
 */
export async function listCategoryTags(
  client: Client,
  category?: Enums<"tool_category">,
): Promise<Tag[]> {
  let query = client
    .from("tool_tags")
    .select("tags!inner(*), tools!inner(category)")
    .eq("tags.kind", "facet");
  if (category) {
    query = query.eq("tools.category", category);
  }
  const { data, error } = await query;

  if (error) {
    throw new Error(`listCategoryTags(${category ?? "all"}): ${error.message}`);
  }
  // One row per (tool, tag), so a tag's row count is how many tools carry it.
  const uses = new Map<string, { tag: Tag; count: number }>();
  for (const { tags } of data) {
    const entry = uses.get(tags.id) ?? { tag: tags, count: 0 };
    entry.count += 1;
    uses.set(tags.id, entry);
  }
  return [...uses.values()]
    .sort((a, b) => b.count - a.count || a.tag.name.localeCompare(b.tag.name))
    .map((entry) => entry.tag);
}

/** One tag by its URL slug. Null when it does not exist. */
export async function getTagBySlug(
  client: Client,
  slug: string,
): Promise<Tag | null> {
  const { data, error } = await client
    .from("tags")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`getTagBySlug(${slug}): ${error.message}`);
  }
  return data;
}

/**
 * Tags ordered by how much they are actually used, most-used first.
 *
 * `tags` carries no usage count, but `tool_tags` and `content_tags` do —
 * popularity is one join away rather than absent, which is what makes the
 * home rail's "Popular tags" a real ordering instead of an alphabetical
 * list wearing the word "popular".
 *
 * Tallied here rather than in SQL because it needs a UNION across two join
 * tables, which PostgREST cannot express: the whole of both tables is under
 * a hundred rows, and they are public-read, so the round trip is cheaper
 * than a migration for a view. Revisit if either table reaches thousands.
 */
export async function listPopularTags(
  client: Client,
  limit = 5,
): Promise<Tag[]> {
  const [tags, toolTags, contentTags] = await Promise.all([
    // Facets only — a "Popular tags" rail offering `free-tier` beside
    // `frontend` invites the same category error VIB-81 shipped.
    listTags(client),
    client.from("tool_tags").select("tag_id"),
    client.from("content_tags").select("tag_id"),
  ]);

  for (const result of [toolTags, contentTags]) {
    if (result.error) {
      throw new Error(`listPopularTags: ${result.error.message}`);
    }
  }

  const uses = new Map<string, number>();
  for (const row of [...(toolTags.data ?? []), ...(contentTags.data ?? [])]) {
    uses.set(row.tag_id, (uses.get(row.tag_id) ?? 0) + 1);
  }

  return (
    tags
      // Unused tags are dropped rather than shown with a silent zero — a tag
      // nothing is filed under is a dead end for whoever clicks it.
      .filter((tag) => uses.has(tag.id))
      .sort(
        (a, b) =>
          (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0) ||
          a.name.localeCompare(b.name),
      )
      .slice(0, limit)
  );
}

/** The use cases (Marketing & Growth, Design & UX…), alphabetical, cached. */
export const listUseCasesCached = publicCached("listUseCases", (client: Client) =>
  listTags(client, "use_case"),
);

/** listCategoryTags for the public directory, cached; see publicCached. */
export const listCategoryTagsCached = publicCached("listCategoryTags", listCategoryTags);
