/*
 * Tools and skills sent in by visitors, as the review queue sees them, and
 * what can be checked about one before it is listed.
 *
 * Alias-free so it runs under plain `node --test`.
 */

import { githubRepoFromUrl, type RepoFacts } from "./skill-facts.ts";
import { SKILL_AGENT_IDS } from "./skill-taxonomy.ts";
import { isFrontmatterCut, parseSkillFrontmatter, skillAccess, splitSkillMd } from "./skill-md.ts";
import type { PRICING_TIERS } from "./tool-facts.ts";

export const SUBMISSION_KINDS = ["tool", "skill"] as const;
export type SubmissionKind = (typeof SUBMISSION_KINDS)[number];

export const SUBMISSION_STATUSES = ["pending", "needs_info", "approved", "declined"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  pending: "Pending",
  needs_info: "Needs info",
  approved: "Approved",
  declined: "Rejected",
};

export const KIND_LABELS: Record<SubmissionKind, string> = { tool: "Tool", skill: "SKILL.md" };

/** One submission, whichever table it came from. */
export type Submission = {
  kind: SubmissionKind;
  id: string;
  createdAt: string;
  status: SubmissionStatus;
  name: string;
  url: string;
  /** A tool category, or a skill category for a skill. Null when the sender was not sure. */
  category: string | null;
  /** The pricing model for a tool, the license for a skill. */
  terms: string;
  description: string;
  email: string | null;
  note: string | null;
  decidedAt: string | null;
  /** The listing made from it. */
  toolId: string | null;
  /** Skills only. */
  agents: string[];
  manifest: string | null;
};

export const submissionHref = ({ kind, id }: { kind: SubmissionKind; id: string }) =>
  `/admin/submissions/${kind}/${id}`;

/** The pricing tier a submission's own words settle, or "" when staff have to pick. */
export function suggestedPricing({ kind, terms }: Pick<Submission, "kind" | "terms">): (typeof PRICING_TIERS)[number] | "" {
  // The skill form only takes open-source licenses.
  if (kind === "skill") return "Open source";
  return terms === "Freemium" || terms === "Paid" ? terms : "";
}

/** What toolEditorSchema needs to list a submission. `body` is the description as plain text, or "" for none. */
export function listingInput(
  submission: Pick<Submission, "kind" | "name" | "url" | "description" | "agents">,
  edits: { slug: string; category: string; pricing: string; body: string },
) {
  const skill = submission.kind === "skill";
  return {
    name: submission.name,
    slug: edits.slug,
    category: skill ? "skills" : edits.category,
    tagline: submission.description,
    description: edits.body,
    pricing_tier: edits.pricing,
    platform: [],
    best_for: "",
    outbound_url: submission.url,
    is_affiliate: null,
    editor_pick: null,
    skill_category: skill ? edits.category : "",
    // Listings record where a skill does not work.
    skill_agents_excluded: skill ? SKILL_AGENT_IDS.filter((agent) => !submission.agents.includes(agent)) : [],
    // A new listing has nothing to announce a revision of.
    announce_revision: null,
    clear_announcement: null,
    revision_note: null,
  };
}

/** "45 min", "4h" or "3d": the average time from sent to decided. Null before the first decision. */
export function averageTurnaround(items: readonly Pick<Submission, "createdAt" | "decidedAt">[]): string | null {
  const waits = items.flatMap(({ createdAt, decidedAt }) =>
    decidedAt ? [Date.parse(decidedAt) - Date.parse(createdAt)] : [],
  );
  if (!waits.length) return null;
  const minutes = waits.reduce((sum, wait) => sum + wait, 0) / waits.length / 60_000;
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`;
}

export type Check = { ok: boolean; text: string; href?: string };

type Listed = { slug: string; name: string; outbound_url: string };

/** The same address however it was typed: no scheme, www, query or trailing slash. */
function addressKey(url: string): string | null {
  try {
    const { hostname, pathname } = new URL(url);
    return `${hostname.replace(/^www\./, "")}${pathname.replace(/(?:\.git)?\/*$/, "")}`.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * What can be told without opening the submitted link. The link itself is not
 * fetched: it is an address a stranger typed, and our server would be the one
 * visiting it. GitHub is asked about the repository instead.
 */
export function submissionChecks(
  submission: Pick<Submission, "kind" | "name" | "url" | "terms" | "manifest">,
  slug: string,
  listed: readonly Listed[],
  repo: RepoFacts | null,
): Check[] {
  const { kind, name, url, terms, manifest } = submission;
  const checks: Check[] = [];

  const https = url.toLowerCase().startsWith("https://");
  checks.push({ ok: https, text: https ? "Link uses https" : "Link is not https" });

  const key = addressKey(url);
  const sameSlug = listed.find((tool) => tool.slug === slug);
  const sameLink = listed.find((tool) => key !== null && addressKey(tool.outbound_url) === key);
  const sameName = listed.find((tool) => tool.name.toLowerCase() === name.toLowerCase());
  checks.push(
    sameSlug
      ? { ok: false, text: `/tools/${slug} is already taken`, href: `/tools/${slug}` }
      : { ok: true, text: "No duplicate slug" },
  );
  const twin = sameLink ?? sameName;
  if (twin && twin !== sameSlug) {
    checks.push({
      ok: false,
      text: `${twin.name} is listed with the same ${sameLink ? "link" : "name"}`,
      href: `/tools/${twin.slug}`,
    });
  }

  if (githubRepoFromUrl(url)) {
    if (!repo) checks.push({ ok: false, text: "GitHub did not confirm the repository" });
    else {
      checks.push(
        repo.archived
          ? { ok: false, text: "GitHub repository is archived" }
          : { ok: true, text: `GitHub repository found, ${repo.stars.toLocaleString("en-GB")} stars` },
      );
      if (kind === "skill" && repo.license !== terms) {
        checks.push({
          ok: false,
          text: repo.license
            ? `GitHub says the license is ${repo.license}, not ${terms}`
            : "GitHub shows no license for the repository",
        });
      }
    }
  }

  if (kind === "skill") checks.push(...manifestChecks(manifest));
  return checks;
}

function manifestChecks(manifest: string | null): Check[] {
  if (!manifest) return [{ ok: false, text: "No SKILL.md pasted, so read it at the link" }];
  if (isFrontmatterCut(manifest) || !splitSkillMd(manifest).frontmatter) {
    return [{ ok: false, text: "SKILL.md frontmatter could not be read" }];
  }
  const { allowedTools } = parseSkillFrontmatter(manifest);
  const readable: Check = { ok: true, text: "SKILL.md frontmatter can be read" };
  if (allowedTools === null) return [readable, { ok: false, text: "Does not say which tools it uses" }];
  const risky = skillAccess(allowedTools).filter(({ kind }) => kind !== "read");
  return [
    readable,
    risky.length
      ? { ok: false, text: `Asks for more than reading: ${risky.map(({ title, scope }) => `${title.toLowerCase()} (${scope})`).join(", ")}` }
      : { ok: true, text: "Only asks to read files" },
  ];
}
