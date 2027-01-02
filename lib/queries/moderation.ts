import type { SupabaseClient } from "@supabase/supabase-js";

import { slugifyHeading } from "@/lib/article-outline";
import { contentHref } from "@/lib/learn";
import { submissionChecks, type ModerationItem } from "@/lib/moderation";
import { listCommentsForModeration } from "@/lib/queries/comments";
import { listSubmissions } from "@/lib/queries/submissions";
import { listAllTestimonials } from "@/lib/queries/testimonials";
import { listToolLinkTargets } from "@/lib/queries/tools";
import { parseSkillFrontmatter } from "@/lib/skill-md";
import { submissionCategoryLabel } from "@/lib/submission-category";
import { STATUS_LABELS } from "@/lib/submissions";
import { timeAgo } from "@/lib/time-ago";
import type { Database } from "@/types/supabase";

type Client = SupabaseClient<Database>;

/** The newest comments read. */
export const QUEUE_LIMIT = 200;

async function listSubmissionItems(client: Client): Promise<ModerationItem[]> {
  const [submissions, listed] = await Promise.all([listSubmissions(client), listToolLinkTargets(client)]);

  return submissions.map((row) => {
    const skill = row.kind === "skill";
    const tools = row.manifest ? parseSkillFrontmatter(row.manifest).allowedTools : null;
    const category = submissionCategoryLabel(row);
    return {
      kind: "submission",
      submissionKind: row.kind,
      id: row.id,
      kindLabel: skill ? "Skill submission" : "Tool submission",
      title: row.name,
      body: row.description,
      meta: [category, row.terms, row.url].join(" · "),
      // "Needs info" is still waiting for a decision.
      status: row.status === "approved" ? "approved" : row.status === "declined" ? "hidden" : "pending",
      statusLabel: STATUS_LABELS[row.status],
      at: row.createdAt,
      facts: [
        { label: "Category", value: category },
        { label: skill ? "License" : "Pricing", value: row.terms },
        row.email
          ? { label: "Submitter", value: row.email, href: `mailto:${encodeURIComponent(row.email)}` }
          : { label: "Submitter", value: "No email given" },
        { label: "Link", value: row.url, href: row.url },
        ...(skill
          ? [
              {
                label: "Asks to use",
                value: tools ? tools.join(", ") || "No tools" : "Not stated in what they pasted",
              },
            ]
          : []),
        ...(row.note ? [{ label: "Moderator note", value: row.note }] : []),
      ],
      // Once it is listed, its own listing would fail the "already listed" check.
      checks:
        row.status === "approved" ? [] : submissionChecks({ url: row.url, slug: slugifyHeading(row.name) }, listed),
      manifest: row.manifest ?? undefined,
    };
  });
}

async function listComments(client: Client): Promise<ModerationItem[]> {
  const comments = await listCommentsForModeration(client, QUEUE_LIMIT);
  const idsOf = (type: string) => [
    ...new Set(comments.filter((c) => c.targetType === type).map((c) => c.targetId)),
  ];
  // Articles and walkthroughs are the only things readers can comment on.
  const [content, wizards] = await Promise.all([
    client.from("content").select("id, title, slug, type").in("id", idsOf("content")),
    client.from("wizards").select("id, title, slug").in("id", idsOf("wizard")),
  ]);
  if (content.error) throw new Error(`listComments(content): ${content.error.message}`);
  if (wizards.error) throw new Error(`listComments(wizards): ${wizards.error.message}`);

  const targets = new Map([
    ...content.data.map((row) => [row.id, { title: row.title, href: contentHref(row.type, row.slug) }] as const),
    ...wizards.data.map((row) => [row.id, { title: row.title, href: `/walkthroughs/${row.slug}` }] as const),
  ]);

  return comments.map((comment) => {
    const target = targets.get(comment.targetId);
    return {
      kind: "comment",
      id: comment.id,
      kindLabel: "Reader comment",
      title: `Comment on ${target?.title ?? "a page that no longer exists"}`,
      body: comment.body,
      meta: [`By ${comment.authorName}`, target?.href].filter(Boolean).join(" · "),
      status: comment.hiddenAt ? "hidden" : "approved",
      statusLabel: comment.hiddenAt ? "Hidden" : "Visible",
      at: comment.createdAt,
      facts: [
        { label: "Author", value: comment.authorName },
        target
          ? { label: "Page", value: target.href, href: target.href }
          : { label: "Page", value: "Deleted" },
        ...(comment.hiddenAt ? [{ label: "Hidden", value: timeAgo(comment.hiddenAt) }] : []),
      ],
      checks: [],
    };
  });
}

async function listTestimonials(client: Client): Promise<ModerationItem[]> {
  const rows = await listAllTestimonials(client);
  return rows.map((row) => ({
    kind: "testimonial",
    id: row.id,
    kindLabel: "Testimonial",
    title: [row.author_name, row.location].filter(Boolean).join(" · "),
    body: row.quote,
    meta: row.published ? "Published" : "Awaiting approval",
    status: row.published ? "approved" : "pending",
    statusLabel: row.published ? "Approved" : "Pending",
    at: row.updated_at,
    facts: [
      { label: "Name", value: row.author_name },
      { label: "Location", value: row.location || "Not given" },
      { label: "Consent given", value: row.consent_at.slice(0, 10) },
      { label: "Order", value: String(row.sort_order) },
      row.source_url
        ? { label: "Source", value: row.source_url, href: row.source_url }
        : { label: "Source", value: "Not recorded" },
    ],
    checks: [],
  }));
}

/**
 * Every submission, comment and testimonial staff can act on: what is waiting
 * first, then newest first. Staff only, by each table's RLS.
 */
export async function listModerationItems(client: Client): Promise<ModerationItem[]> {
  const queues = await Promise.all([
    listSubmissionItems(client),
    listComments(client),
    listTestimonials(client),
  ]);
  return queues
    .flat()
    .sort(
      (a, b) =>
        Number(b.status === "pending") - Number(a.status === "pending") || b.at.localeCompare(a.at),
    );
}

/** Publish or unpublish a quote, correct its words, or both at once. */
export async function moderateTestimonial(
  client: Client,
  id: string,
  values: { published?: boolean; quote?: string; quote_html?: null },
): Promise<void> {
  const { error } = await client
    .from("testimonials")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id)
    // Without this, a quote deleted meanwhile would read as a success.
    .select("id")
    .single();
  if (error) throw new Error(`moderateTestimonial(${id}): ${error.message}`);
}
