/*
 * What the Moderation screen lists and how it filters. Alias-free so it runs
 * under plain `node --test`, like lib/admin-modules.ts.
 */

import type { SubmissionKind } from "./submissions.ts";

export const MODERATION_KINDS = ["submission", "comment", "testimonial"] as const;
export type ModerationKind = (typeof MODERATION_KINDS)[number];

export const MODERATION_STATUSES = ["pending", "approved", "hidden"] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export type ModerationItem = {
  kind: ModerationKind;
  id: string;
  kindLabel: string;
  title: string;
  /** What they wrote. Plain text, never rendered as HTML. */
  body: string;
  /** The small line under the body, and the inspector's subtitle. */
  meta: string;
  status: ModerationStatus;
  /** The status in this kind's own words: a comment is Visible, not Approved. */
  statusLabel: string;
  at: string;
  facts: { label: string; value: string; href?: string }[];
  checks: { ok: boolean; text: string }[];
  /** Which table a submission is in. Set on submissions only. */
  submissionKind?: SubmissionKind;
  /** The SKILL.md a visitor pasted. */
  manifest?: string;
};

export const moderationHref = (item: Pick<ModerationItem, "kind" | "id">) =>
  `/admin/moderation/${item.kind}/${item.id}`;

/** `?queue=` as a kind, or "all" for anything else. */
export function queueFrom(value: unknown): ModerationKind | "all" {
  return MODERATION_KINDS.find((kind) => kind === value) ?? "all";
}

/** Queue tab, status and search box combined. */
export function filterModeration(
  items: readonly ModerationItem[],
  queue: ModerationKind | "all",
  status: ModerationStatus | "all",
  query: string,
): ModerationItem[] {
  const needle = query.trim().toLowerCase();
  return items.filter(
    (item) =>
      (queue === "all" || item.kind === queue) &&
      (status === "all" || item.status === status) &&
      `${item.title}\n${item.meta}\n${item.body}`.toLowerCase().includes(needle),
  );
}

/** The https and already-listed checks on a submitted link. */
export function submissionChecks(
  submission: { url: string; slug: string },
  listed: readonly { slug: string; outbound_url: string | null }[],
): ModerationItem["checks"] {
  const plain = (url: string | null) =>
    (url ?? "").toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  const taken = listed.some(
    (tool) => tool.slug === submission.slug || plain(tool.outbound_url) === plain(submission.url),
  );
  const https = submission.url.toLowerCase().startsWith("https://");
  return [
    { ok: https, text: https ? "Link uses HTTPS" : "Link does not use HTTPS" },
    { ok: !taken, text: taken ? "Same name or link as a listing we already have" : "Not listed yet" },
  ];
}
