import { unstable_cache } from "next/cache";
import { z } from "zod";

import {
  parseRepo,
  SKILL_MD_PREVIEW,
  type RepoFacts,
  type SkillDetail,
} from "@/lib/skill-facts";
import { parseSkillFrontmatter, skillMdCandidates } from "@/lib/skill-md";

/**
 * GitHub adapter (VIB-130).
 *
 * The one module that knows stars, last push, licence and a skill's own files
 * come from GitHub. Works with no key at 60 requests an hour per server IP; set
 * `GITHUB_TOKEN` (a fine-grained token with no permissions — public data
 * only) in Netlify to raise that to 5,000. Server-only: the token never
 * reaches the browser.
 *
 * Every failure, rate limiting included, resolves to null — the same
 * contract as the OpenRouter and skills.sh adapters.
 */

const API = "https://api.github.com";

/*
 * Stars and pushes move slowly. Six hours keeps the unauthenticated budget
 * comfortable: a cold cache costs one call per repo, not one per view.
 */
const REVALIDATE_SECONDS = 6 * 3600;

function apiHeaders(): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  };
}

/** `owner` and `repo` come from githubRepoFromUrl or a parsed SkillSource, both segment-checked. */
export async function getRepoFacts(owner: string, repo: string): Promise<RepoFacts | null> {
  try {
    const response = await fetch(`${API}/repos/${owner}/${repo}`, {
      headers: apiHeaders(),
      next: { revalidate: REVALIDATE_SECONDS },
      // A hung request would hold the whole page until the host's function timeout (VIB-175).
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error(`github ${owner}/${repo}: HTTP ${response.status}`);
      return null;
    }
    return parseRepo(await response.json());
  } catch (error) {
    console.error(`github ${owner}/${repo}:`, error);
    return null;
  }
}

// ---------------------------------------------------------------------------
// A skill's own files

const RAW = "https://raw.githubusercontent.com";

const TreeSchema = z.object({
  /** GitHub cuts very large repositories short and says so here. */
  truncated: z.boolean().nullish(),
  tree: z.array(z.object({ path: z.string(), type: z.string(), size: z.number().nullish() })),
});

/** SKILL.md files change rarely, and each cold skill costs one API call. */
const SKILL_REVALIDATE_SECONDS = 24 * 3600;

/** How long a lookup GitHub could not finish is kept before it is tried again. */
const RETRY_MS = 15 * 60 * 1000;

/** How many SKILL.md files to open while confirming a loose folder match. */
const MAX_CANDIDATES = 4;

/** Null for a 404. Anything else that is not a 200 throws, so it is retried rather than cached. */
async function fetchGitHub(url: string, headers?: Record<string, string>): Promise<Response | null> {
  const response = await fetch(url, {
    headers,
    // The parsed result is cached below; a big repo's file list is over the data cache's 2MB limit.
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

const rawFile = async (owner: string, repo: string, path: string) =>
  (await fetchGitHub(`${RAW}/${owner}/${repo}/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`))?.text() ??
  null;

type RepoFiles = { files: { path: string; size: number }[]; complete: boolean };

/** The repository's files, or null when the API is out of budget or down. */
async function repoFiles(owner: string, repo: string): Promise<RepoFiles | null> {
  try {
    const response = await fetchGitHub(`${API}/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`, apiHeaders());
    // A deleted or private repository has no files, and asking again will not find any.
    if (!response) return { files: [], complete: true };
    const { tree, truncated } = TreeSchema.parse(await response.json());
    return {
      files: tree
        .filter((entry) => entry.type === "blob")
        .map((entry) => ({ path: entry.path, size: entry.size ?? 0 })),
      complete: !truncated,
    };
  } catch (error) {
    console.error(`github ${owner}/${repo} files:`, error);
    return null;
  }
}

export type RepoSkill = SkillDetail & {
  /** The folder holding SKILL.md, "" for the repository root. */
  folder: string;
};

/** `complete` is false when GitHub could not answer in full, so the result may be missing something. */
type Lookup = { skill: RepoSkill | null; complete: boolean; at: number };

async function findRepoSkill(owner: string, repo: string, skill: string): Promise<Omit<Lookup, "at">> {
  const listed = await repoFiles(owner, repo);
  const complete = listed?.complete ?? false;
  /*
   * With no full list (60 API calls an hour without a token), the usual
   * folders are still worth a try: raw file reads are not on that budget.
   */
  const candidates = [
    ...skillMdCandidates(listed?.files.map((file) => file.path) ?? [], skill).slice(0, MAX_CANDIDATES),
    ...(complete
      ? []
      : [`skills/${skill}`, skill, `.claude/skills/${skill}`].map((folder) => ({
          path: `${folder}/SKILL.md`,
          exact: true,
        }))),
  ];

  for (const { path, exact } of candidates) {
    const text = await rawFile(owner, repo, path);
    if (!text) continue;
    if (!exact && parseSkillFrontmatter(text).name?.toLowerCase() !== skill.toLowerCase()) continue;
    const folder = path.slice(0, -"SKILL.md".length);
    return {
      complete,
      skill: {
        installs: null,
        folder: folder.replace(/\/$/, ""),
        // The root folder is the whole repository, which is not what "in this skill" means.
        // Part of a list would hide scripts, so it counts as no list.
        files:
          folder && listed?.complete
            ? listed.files
                .filter((file) => file.path.startsWith(folder))
                .map((file) => ({ path: file.path.slice(folder.length), size: file.size }))
            : [],
        skillMd: text.slice(0, SKILL_MD_PREVIEW),
        skillMdTruncated: text.length > SKILL_MD_PREVIEW,
      },
    };
  }
  return { complete, skill: null };
}

/**
 * Every outcome is cached, failures too: while GitHub is down, each view would
 * otherwise wait out the timeouts again. `attempt` is part of the cache key.
 */
const cachedLookup = unstable_cache(
  async (owner: string, repo: string, skill: string, attempt: number): Promise<Lookup> => {
    try {
      return { ...(await findRepoSkill(owner, repo, skill)), at: Date.now() };
    } catch (error) {
      console.error(`github ${owner}/${repo} skill ${skill} (attempt ${attempt}):`, error);
      return { skill: null, complete: false, at: Date.now() };
    }
  },
  ["github-skill-lookup"],
  { revalidate: SKILL_REVALIDATE_SECONDS },
);

/** One skill's SKILL.md preview and file list, from its repository. Null when not found or unknown. */
export async function getRepoSkill(owner: string, repo: string, skill: string): Promise<RepoSkill | null> {
  const first = await cachedLookup(owner, repo, skill, 0);
  if (first.complete || Date.now() - first.at < RETRY_MS) return first.skill;
  // An incomplete answer is good for minutes, not the day: look again once per window.
  const retry = await cachedLookup(owner, repo, skill, Math.floor(Date.now() / RETRY_MS));
  return retry.skill ?? first.skill;
}
