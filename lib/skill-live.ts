import { unstable_cache } from "next/cache";

import { getRepoFacts, getRepoSkill } from "@/lib/integrations/github";
import {
  getSkillAudits,
  getSkillDetail,
  getSkillInstalls,
} from "@/lib/integrations/skills-sh";
import { listTools, type Tool } from "@/lib/queries/tools";
import {
  bySkillPopularity,
  formatCount,
  installCommand,
  parseSkillSource,
  skillLine,
  skillRepo,
  type RepoFacts,
  type SkillAudit,
  type SkillDetail,
  type SkillSource,
  toolRepo,
} from "@/lib/skill-facts";

/*
 * Live skill facts for a tool row (VIB-130): the two adapters, combined the
 * way the pages need them. Kept out of both adapters so each still knows only
 * its own service, and out of the pages so the directory and the hub cannot
 * compute a skill's card line two different ways.
 */

type SkillRow = Pick<Tool, "category" | "skills_sh_source" | "outbound_url">;
type Client = Parameters<typeof listTools>[0];

export type SkillCardFacts = {
  installs: number | null;
  stars: number | null;
  /** SPDX id, e.g. "MIT". */
  license: string | null;
};

/** Installs and stars for one card. Both null for anything that is not a skill. */
export async function getSkillCardFacts(
  tool: SkillRow,
): Promise<SkillCardFacts> {
  const source = parseSkillSource(tool.skills_sh_source);
  const repo =
    tool.category === "skills" ? skillRepo(source, tool.outbound_url) : null;
  const [installs, facts] = await Promise.all([
    source ? getSkillInstalls(source) : null,
    repo ? getRepoFacts(repo.owner, repo.repo) : null,
  ]);
  return { installs, stars: facts?.stars ?? null, license: facts?.license ?? null };
}

/** "105.6K", or null when the repository or its count is not known. */
export async function getToolStars(
  tool: Pick<Tool, "github_repo" | "skills_sh_source" | "outbound_url">,
): Promise<string | null> {
  const repo = toolRepo(tool);
  const stars = repo ? await cachedStars(repo.owner, repo.repo) : null;
  return stars === null ? null : formatCount(stars);
}

/** Remembers a miss too, for the reason cachedCardFacts below gives. */
const cachedStars = unstable_cache(
  async (owner: string, repo: string) =>
    (await getRepoFacts(owner, repo))?.stars ?? null,
  ["tool-stars"],
  { revalidate: 15 * 60 },
);

/*
 * Every card's facts for a set of rows, cached as one entry (VIB-180).
 *
 * Each adapter call is cached on its own, but a *failed* one is not, so with
 * 65 skills a GitHub or skills.sh hiccup meant every home and /skills render
 * re-ran the misses and waited out their 5s timeouts: 6.5s pages in prod.
 * Caching the combined result means a render reads one entry and a refresh
 * happens in the background.
 *
 * ponytail: a miss is remembered as "no count" until the entry refreshes,
 * which is why this is 15 minutes rather than the adapters' hours.
 */
const cachedCardFacts = unstable_cache(
  (rows: SkillRow[]) => Promise.all(rows.map(getSkillCardFacts)),
  ["skill-card-facts-license"],
  { revalidate: 15 * 60 },
);

/** Only the fields the lookup reads, so the cache key stays small and stable. */
const factsFor = (tools: ReadonlyArray<SkillRow>) =>
  cachedCardFacts(
    tools.map(({ category, skills_sh_source, outbound_url }) => ({
      category,
      skills_sh_source,
      outbound_url,
    })),
  );

/**
 * Card lines for a grid, keyed by tool id. Only skills are looked up; every
 * adapter call is cached, so a grid of skills costs nothing after the first
 * view each hour.
 */
export async function getSkillCardLines(
  tools: ReadonlyArray<SkillRow & Pick<Tool, "id">>,
): Promise<Map<string, string>> {
  const skills = tools.filter((tool) => tool.category === "skills");
  const facts = await factsFor(skills);
  const lines = skills.map(
    (tool, i) =>
      [tool.id, skillLine(facts[i].installs, facts[i].stars)] as const,
  );
  return new Map(lines.filter(([, line]) => line !== ""));
}

export type RankedSkill = SkillCardFacts & {
  tool: Tool;
  name: string;
  line: string;
};

/**
 * Every skill, most installed first, with its card facts (VIB-131). The
 * /skills hub shows them all; the homepage takes the head of the list. When
 * skills.sh is unavailable the order falls back to stars, then name.
 */
export async function listRankedSkills(
  client: Client,
  limit?: number,
): Promise<RankedSkill[]> {
  const { tools } = await listTools(client, {
    category: "skills",
    pageSize: SKILL_LIST_LIMIT,
  });
  const facts = await factsFor(tools);
  const ranked = tools.map((tool, i) => ({
    tool,
    name: tool.name,
    ...facts[i],
    line: skillLine(facts[i].installs, facts[i].stars),
  }));
  ranked.sort(bySkillPopularity);
  return limit === undefined ? ranked : ranked.slice(0, limit);
}

/** Every skill fits on one page today; the directory paginates if this is ever outgrown. */
const SKILL_LIST_LIMIT = 100;

export type SkillPageFacts = {
  /** The parsed skills.sh pointer, for per-agent install text (VIB-132). */
  source: SkillSource | null;
  command: string | null;
  installs: number | null;
  repo: { owner: string; repo: string } | null;
  repoFacts: RepoFacts | null;
  detail: SkillDetail | null;
  /** The skill's folder on GitHub, or the repository when the folder is not known. */
  sourceUrl: string | null;
  /** skills.sh gave us the files, so /tools/[slug]/download can build a ZIP. */
  hasZip: boolean;
  audits: SkillAudit[];
  /** A pack names a repository of skills rather than one skill. */
  isPack: boolean;
};

async function getFiles(
  source: SkillSource | null,
): Promise<{ detail: SkillDetail | null; folder: string; hasZip: boolean }> {
  if (!source?.skill) return { detail: null, folder: "", hasZip: false };
  const listed = await getSkillDetail(source);
  if (listed?.skillMd) return { detail: listed, folder: "", hasZip: true };
  const found = await getRepoSkill(source.owner, source.repo, source.skill);
  return {
    detail: found ? { ...found, installs: listed?.installs ?? null } : listed,
    folder: found?.folder ?? "",
    hasZip: false,
  };
}

/** Everything the skill detail section shows. Null when there is nothing to show. */
export async function getSkillPageFacts(
  tool: SkillRow,
): Promise<SkillPageFacts | null> {
  if (tool.category !== "skills") return null;
  const source = parseSkillSource(tool.skills_sh_source);
  const repo = skillRepo(source, tool.outbound_url);
  if (!source && !repo) return null;

  /*
   * skills.sh first, then the repository itself. skills.sh only answers with a
   * Vercel token, so on Netlify the files always come from GitHub.
   */
  const [{ detail, folder, hasZip }, packInstalls, repoFacts, audits] = await Promise.all([
    getFiles(source),
    source && !source.skill ? getSkillInstalls(source) : null,
    repo ? getRepoFacts(repo.owner, repo.repo) : null,
    source ? getSkillAudits(source) : [],
  ]);

  return {
    source,
    command: source ? installCommand(source) : null,
    installs: detail?.installs ?? packInstalls,
    repo,
    repoFacts,
    detail,
    sourceUrl: repo
      ? `https://github.com/${repo.owner}/${repo.repo}${folder ? `/tree/HEAD/${folder}` : ""}`
      : null,
    hasZip,
    audits,
    isPack: source !== null && source.skill === null,
  };
}
