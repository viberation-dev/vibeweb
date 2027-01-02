import type { SupabaseClient } from "@supabase/supabase-js";

import type { AdminModuleId } from "@/lib/admin-modules";
import { displayName } from "@/lib/comment-tree";
import { listSubmissions } from "@/lib/queries/submissions";
import type { Submission } from "@/lib/submissions";
import type { Database } from "@/types/supabase";

type Client = SupabaseClient<Database>;

const DAY = 86_400_000;
const since = (days: number) => new Date(Date.now() - days * DAY).toISOString();

/** Something on the dashboard a staff member may want to act on. */
export type ReviewItem = {
  kind: "comment" | "testimonial" | "tool" | "skill";
  id: string;
  title: string;
  detail: string;
  at: string;
  /** Only ever true for a comment: shown so a hide can be undone. */
  hidden: boolean;
};

export type ActivityItem = { key: string; title: string; href: string; at: string };

export type AdminOverview = {
  /** Null is a failed read, shown as a dash. It never means zero. */
  counts: Partial<Record<AdminModuleId, number | null>>;
  toolsThisMonth: number | null;
  contentDrafts: number | null;
  comparisonDrafts: number | null;
  /** Null when either list failed to load. */
  review: { items: ReviewItem[]; open: number } | null;
  activity: ActivityItem[] | null;
};

/** One failed panel must not take the whole dashboard down. */
async function orNull<T>(label: string, read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (error) {
    console.error(`getAdminOverview(${label}):`, error);
    return null;
  }
}

async function count(
  request: PromiseLike<{ count: number | null; error: { message: string } | null }>,
): Promise<number> {
  const { count: total, error } = await request;
  if (error || total === null) throw new Error(error?.message ?? "no count returned");
  return total;
}

const HEAD = { count: "exact", head: true } as const;

/**
 * This week's comments, every unpublished testimonial and every submitted tool
 * or skill nobody has looked at yet, newest first.
 *
 * Comments go live when posted, so there is nothing to approve: they are here
 * to be read, and leave after a week. The full list is /admin/moderation.
 */
async function listReviewItems(
  client: Client,
  pending: Promise<Submission[]>,
): Promise<AdminOverview["review"]> {
  const [comments, drafts, submissions] = await Promise.all([
    client
      .from("comments")
      .select("id, body, created_at, hidden_at, author:profiles!comments_user_id_fkey(username)")
      .gte("created_at", since(7))
      .order("created_at", { ascending: false }),
    client
      .from("testimonials")
      .select("id, quote, author_name, updated_at")
      .eq("published", false)
      .order("updated_at", { ascending: false }),
    pending,
  ]);
  if (comments.error) throw new Error(comments.error.message);
  if (drafts.error) throw new Error(drafts.error.message);

  const items: ReviewItem[] = [
    ...comments.data.map((row) => ({
      kind: "comment" as const,
      id: row.id,
      title: displayName(row.author?.username ?? null),
      detail: row.body,
      at: row.created_at,
      hidden: row.hidden_at !== null,
    })),
    ...drafts.data.map((row) => ({
      kind: "testimonial" as const,
      id: row.id,
      title: row.author_name,
      detail: row.quote,
      at: row.updated_at,
      hidden: false,
    })),
    ...submissions.map((row) => ({
      kind: row.kind,
      id: row.id,
      title: row.name,
      detail: row.description,
      at: row.createdAt,
      hidden: false,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return { items, open: items.filter((item) => !item.hidden).length };
}

/**
 * The latest edits, read from each table's own timestamps: there is no audit
 * log, so this says what changed and when, not who changed it.
 */
async function listActivity(
  client: Client,
  includeSettings: boolean,
  limit = 6,
): Promise<ActivityItem[]> {
  const newest = { ascending: false } as const;
  const [tools, content, comparisons, collections, design] = await Promise.all([
    client.from("tools").select("id, name, updated_at").order("updated_at", newest).limit(limit),
    client.from("content").select("id, title, updated_at").order("updated_at", newest).limit(limit),
    client
      .from("tool_comparisons")
      .select("id, slug, updated_at")
      .order("updated_at", newest)
      .limit(limit),
    client
      .from("collections")
      .select("id, title, updated_at")
      .order("updated_at", newest)
      .limit(limit),
    includeSettings
      ? client
          .from("design_token_history")
          .select("id, summary, created_at")
          .order("created_at", newest)
          .limit(limit)
      : { data: [], error: null },
  ]);
  const error =
    tools.error ?? content.error ?? comparisons.error ?? collections.error ?? design.error;
  if (error) throw new Error(error.message);

  return [
    ...(tools.data ?? []).map((row) => ({
      key: `tool-${row.id}`,
      title: row.name,
      href: `/admin/tools/${row.id}`,
      at: row.updated_at,
    })),
    ...(content.data ?? []).map((row) => ({
      key: `content-${row.id}`,
      title: row.title,
      href: `/admin/content/${row.id}`,
      at: row.updated_at,
    })),
    ...(comparisons.data ?? []).map((row) => ({
      key: `comparison-${row.id}`,
      title: row.slug.replaceAll("-", " "),
      href: `/admin/comparisons/${row.id}`,
      at: row.updated_at,
    })),
    ...(collections.data ?? []).map((row) => ({
      key: `collection-${row.id}`,
      title: row.title,
      href: `/admin/collections/${row.id}`,
      at: row.updated_at,
    })),
    ...(design.data ?? []).map((row) => ({
      key: `design-${row.id}`,
      title: `Design: ${row.summary}`,
      href: "/admin/settings",
      at: row.created_at,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}

/** Everything the /admin dashboard shows, read in parallel. Staff only, by RLS. */
export async function getAdminOverview(
  client: Client,
  superAdmin: boolean,
): Promise<AdminOverview> {
  // Shared, so the count still shows when another part of the review list fails.
  const pending = listSubmissions(client, "pending");
  const [
    tools,
    toolsThisMonth,
    content,
    contentDrafts,
    announcements,
    comparisons,
    comparisonDrafts,
    testimonials,
    comments,
    collections,
    submissions,
    review,
    activity,
  ] = await Promise.all([
    orNull("tools", count(client.from("tools").select("id", HEAD))),
    orNull(
      "toolsThisMonth",
      count(client.from("tools").select("id", HEAD).gte("created_at", since(30))),
    ),
    orNull("content", count(client.from("content").select("id", HEAD).neq("type", "announcement"))),
    orNull(
      "contentDrafts",
      count(
        client
          .from("content")
          .select("id", HEAD)
          .neq("type", "announcement")
          .eq("status", "draft"),
      ),
    ),
    orNull(
      "announcements",
      count(client.from("content").select("id", HEAD).eq("type", "announcement")),
    ),
    orNull("comparisons", count(client.from("tool_comparisons").select("id", HEAD))),
    orNull(
      "comparisonDrafts",
      count(client.from("tool_comparisons").select("id", HEAD).eq("published", false)),
    ),
    orNull("testimonials", count(client.from("testimonials").select("id", HEAD))),
    orNull(
      "comments",
      count(client.from("comments").select("id", HEAD).gte("created_at", since(7))),
    ),
    orNull("collections", count(client.from("collections").select("id", HEAD))),
    orNull("submissions", pending.then((rows) => rows.length)),
    orNull("review", listReviewItems(client, pending)),
    orNull("activity", listActivity(client, superAdmin)),
  ]);

  return {
    counts: {
      tools,
      content,
      announcements,
      comparisons,
      testimonials,
      comments,
      collections,
      submissions,
    },
    toolsThisMonth,
    contentDrafts,
    comparisonDrafts,
    review,
    activity,
  };
}
