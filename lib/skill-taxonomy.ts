/*
 * Skill categories, agents and how to install into each (VIB-132).
 *
 * Pure and alias-free so it runs under plain `node --test`, like
 * lib/skill-facts.ts. The database mirrors two lists here: the
 * `skill_category` enum and the `tools_skill_agents_excluded_known` CHECK.
 */

/*
 * Type-only, so strip-types erases it and this file still runs under plain
 * `node --test`. Relative, not the `@/` alias, for the reason
 * lib/validation/guide.ts records.
 */
import type { NestedBlock, TabsBlock } from "./validation/blocks.ts";

// ---------------------------------------------------------------------------
// Categories

export const SKILL_CATEGORIES = [
  { value: "design_ui", label: "Design & UI" },
  { value: "frontend", label: "Frontend" },
  { value: "backend_apis", label: "Backend & APIs" },
  { value: "testing_qa", label: "Testing & QA" },
  { value: "code_review", label: "Code review" },
  { value: "debugging", label: "Debugging" },
  { value: "planning_workflow", label: "Planning & workflow" },
  { value: "docs_writing", label: "Docs & writing" },
  { value: "data_analysis", label: "Data & analysis" },
  { value: "devops_deploy", label: "DevOps & deploy" },
  { value: "security", label: "Security" },
  { value: "marketing_content", label: "Marketing & content" },
  { value: "documents_office", label: "Documents & office" },
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number]["value"];

export const SKILL_CATEGORY_VALUES: readonly SkillCategory[] = SKILL_CATEGORIES.map((c) => c.value);

export function toSkillCategory(value: string | null | undefined): SkillCategory | undefined {
  return SKILL_CATEGORY_VALUES.find((category) => category === value);
}

export function skillCategoryLabel(value: SkillCategory): string {
  return SKILL_CATEGORIES.find((category) => category.value === value)!.label;
}

// ---------------------------------------------------------------------------
// Agents

/**
 * How a skill gets into an agent. `folder` agents read skills from disk and
 * the skills CLI can target them; `upload` agents take a ZIP through their
 * own settings screen.
 */
export type SkillAgent =
  | {
      id: string;
      label: string;
      kind: "folder";
      /** The skills CLI's `-a` value. */
      cliAgent: string;
      /** Relative to the project root. */
      projectPath: string;
      personalPath: string;
      /** The CLI writes the shared `.agents/skills` folder instead of the two above. */
      cliShared?: true;
      note?: string;
      docs: string;
    }
  | {
      id: string;
      label: string;
      kind: "upload";
      steps: readonly string[];
      note?: string;
      docs: string;
    };

/**
 * Every path and menu below was checked against the vendor's own docs on
 * 2026-09-13 (links in `docs`). Where a vendor and the skills CLI disagree on
 * a personal folder, the vendor wins: it is what the agent actually reads.
 * `cliShared` marks where the CLI's own table differs (vercel-labs/skills
 * docs/agents.md, 2026-12-26), so a command never names a folder it skips.
 */
export const SKILL_AGENTS = [
  {
    id: "claude-code",
    label: "Claude Code",
    kind: "folder",
    cliAgent: "claude-code",
    projectPath: ".claude/skills",
    personalPath: "~/.claude/skills",
    note: "Picked up in the current session, no restart needed.",
    docs: "https://code.claude.com/docs/en/skills",
  },
  {
    id: "claude-ai",
    label: "Claude.ai",
    kind: "upload",
    steps: [
      "In Settings > Capabilities, turn on Code execution and file creation.",
      "Go to Customize > Skills, press +, then Create skill.",
      "Choose Upload a skill and pick the ZIP you downloaded.",
    ],
    note: "Free, Pro and Max plans. On Team and Enterprise, an owner turns skills on in Organization settings first.",
    docs: "https://support.claude.com/en/articles/12512180-use-skills-in-claude",
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    kind: "upload",
    steps: [
      "Open Skills in ChatGPT and select Create.",
      "Select Upload from your computer and pick the ZIP you downloaded.",
      "Wait for ChatGPT's safety scan. A skill marked Needs Review asks you to check it before use.",
    ],
    note: "Skills that rely on scripts or a terminal may not work unchanged in ChatGPT.",
    docs: "https://help.openai.com/en/articles/20001066-skills-in-chatgpt",
  },
  {
    id: "codex",
    label: "Codex",
    kind: "folder",
    cliAgent: "codex",
    projectPath: ".agents/skills",
    personalPath: "~/.agents/skills",
    note: "Restart Codex if the skill does not show up.",
    docs: "https://learn.chatgpt.com/docs/build-skills",
  },
  {
    id: "cursor",
    label: "Cursor",
    kind: "folder",
    cliAgent: "cursor",
    projectPath: ".cursor/skills",
    personalPath: "~/.cursor/skills",
    cliShared: true,
    note: "Run it by typing / and the skill name in chat.",
    docs: "https://docs.grok.com/build/agents-window/skills",
  },
  {
    id: "github-copilot",
    label: "GitHub Copilot",
    kind: "folder",
    cliAgent: "github-copilot",
    projectPath: ".github/skills",
    personalPath: "~/.copilot/skills",
    cliShared: true,
    note: "Works in Copilot CLI, the cloud agent and agent mode in VS Code and JetBrains.",
    docs: "https://docs.github.com/en/copilot/concepts/agents/about-agent-skills",
  },
  {
    id: "antigravity",
    label: "Antigravity",
    kind: "folder",
    cliAgent: "antigravity",
    projectPath: ".agents/skills",
    personalPath: "~/.gemini/config/skills",
    docs: "https://antigravity.google/docs/skills/",
  },
  {
    id: "gemini-cli",
    label: "Gemini CLI",
    kind: "folder",
    cliAgent: "gemini-cli",
    projectPath: ".gemini/skills",
    personalPath: "~/.gemini/skills",
    cliShared: true,
    note: "Run /skills to check it was found.",
    docs: "https://geminicli.com/docs/cli/skills/",
  },
] as const satisfies readonly SkillAgent[];

export type SkillAgentId = (typeof SKILL_AGENTS)[number]["id"];

export const SKILL_AGENT_IDS: readonly SkillAgentId[] = SKILL_AGENTS.map((agent) => agent.id);

export function toSkillAgent(value: string | null | undefined): SkillAgentId | undefined {
  return SKILL_AGENT_IDS.find((id) => id === value);
}

export function skillAgentLabel(id: SkillAgentId): string {
  return SKILL_AGENTS.find((agent) => agent.id === id)!.label;
}

/** Agents a skill works in: all of them, minus the ones staff marked. Unknown ids are ignored. */
export function agentsFor(excluded: readonly string[]): SkillAgentId[] {
  return SKILL_AGENT_IDS.filter((id) => !excluded.includes(id));
}

/**
 * True when a chat app (an `upload` agent such as Claude.ai) is excluded,
 * which in practice means the skill needs a shell or files (VIB-146). Cards
 * say "Coding agents only" so chat users see it before they click.
 */
export function isCodingAgentsOnly(excluded: readonly string[]): boolean {
  return SKILL_AGENTS.some((agent) => agent.kind === "upload" && excluded.includes(agent.id));
}

/**
 * A skill card's labels drawn from columns rather than tags (VIB-146): its
 * category, and "Coding agents only" when a chat app cannot run it.
 */
export function skillCardExtras(
  skill: { skill_category: string | null; skill_agents_excluded: readonly string[] },
  { withCategory = true } = {},
): string[] {
  const category = withCategory ? toSkillCategory(skill.skill_category) : undefined;
  return [
    ...(category ? [skillCategoryLabel(category)] : []),
    ...(isCodingAgentsOnly(skill.skill_agents_excluded) ? ["Coding agents only"] : []),
  ];
}

/** The Key info "Works in" row: every agent, or every agent except the excluded ones. */
export function worksInSummary(excluded: readonly string[]): string {
  const missing = SKILL_AGENTS.filter((agent) => excluded.includes(agent.id)).map((a) => a.label);
  if (!missing.length) return "Every agent listed here, including Claude.ai and ChatGPT";
  const list =
    missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} or ${missing.at(-1)}`;
  return isCodingAgentsOnly(excluded) && !excluded.some((id) => ["claude-code", "codex", "cursor"].includes(id))
    ? `Coding agents such as Claude Code, Codex and Cursor; not ${list}`
    : `Every agent listed here except ${list}`;
}

// ---------------------------------------------------------------------------
// Install text

type Source = { owner: string; repo: string; skill: string | null };

/** The folder `agentInstallCommand` writes to, which is not always the agent's own. */
export function cliInstallPath(
  agent: { projectPath: string; personalPath: string; cliShared?: true },
  everywhere = false,
): string {
  if (agent.cliShared) return everywhere ? "~/.agents/skills" : ".agents/skills";
  return everywhere ? agent.personalPath : agent.projectPath;
}

/** `npx skills add … -a claude-code`, the skills CLI's own per-agent install. `-g` is every project. */
export function agentInstallCommand(source: Source, cliAgent: string, everywhere = false): string {
  const skill = source.skill ? ` --skill ${source.skill}` : "";
  return `npx skills add https://github.com/${source.owner}/${source.repo}${skill} -a ${cliAgent}${everywhere ? " -g" : ""}`;
}

/**
 * A prompt to paste into a folder agent so it installs the skill itself —
 * for people who would rather not run a command. It names the exact folder
 * and asks the agent to show the files first, because installing a skill is
 * trusting its instructions.
 */
export function agentInstallPrompt(
  source: Source,
  agent: { label: string; projectPath: string; personalPath: string },
  everywhere = false,
): string {
  const repo = `https://github.com/${source.owner}/${source.repo}`;
  const what = source.skill ? `the "${source.skill}" skill from ${repo}` : `the skills in ${repo}`;
  const where = everywhere ? `${agent.personalPath}/ so it works in all my projects` : `${agent.projectPath}/ in this project`;
  return [
    `Install ${what} for ${agent.label}.`,
    `Copy the skill folder (the one containing SKILL.md, with any scripts or reference files next to it) into ${where}.`,
    "Before copying, show me the SKILL.md and list any scripts it includes, and wait for me to confirm.",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// /skills filters

export type SkillFilters = {
  category?: SkillCategory;
  agent?: SkillAgentId;
  /** A GitHub owner, as it appears in the repo URL. */
  creator?: string;
  /** A use case tag slug, e.g. `marketing-growth`. */
  use?: string;
  /** Free text from the search box. */
  q?: string;
};

const SLUG = /^[a-z0-9-]{1,60}$/;
const OWNER = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/;

/** Untrusted URL params narrowed to real values. Unknown ones are dropped, not 404'd. */
export function toSkillFilters(params: {
  category?: string;
  agent?: string;
  creator?: string;
  use?: string;
  q?: string;
}): SkillFilters {
  // A repeated ?q= arrives as an array, whatever the type says.
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  return {
    // Only present when set, so existing deep-equal checks stay unchanged.
    ...(params.use && SLUG.test(params.use) ? { use: params.use } : {}),
    ...(q ? { q } : {}),
    category: toSkillCategory(params.category),
    agent: toSkillAgent(params.agent),
    creator: params.creator && OWNER.test(params.creator) ? params.creator : undefined,
  };
}

export function skillsHref(filters: SkillFilters): string {
  const query = new URLSearchParams();
  if (filters.category) query.set("category", filters.category);
  if (filters.agent) query.set("agent", filters.agent);
  if (filters.creator) query.set("creator", filters.creator);
  if (filters.use) query.set("use", filters.use);
  if (filters.q) query.set("q", filters.q);
  const search = query.toString();
  return search ? `/skills?${search}` : "/skills";
}

type FilterableSkill = {
  category: SkillCategory | null;
  agentsExcluded: readonly string[];
  creator: string | null;
  /** Use case slugs the skill carries. */
  useCases?: readonly string[];
  /** Everything the search box reads: name, tagline, category, tags, agents. */
  text?: string;
};

/** Whether a skill passes every active filter. Creators compare case-insensitively, as GitHub does. */
export function matchesSkillFilters(skill: FilterableSkill, filters: SkillFilters): boolean {
  if (filters.category && skill.category !== filters.category) return false;
  if (filters.agent && skill.agentsExcluded.includes(filters.agent)) return false;
  if (filters.creator && skill.creator?.toLowerCase() !== filters.creator.toLowerCase()) return false;
  if (filters.use && !skill.useCases?.includes(filters.use)) return false;
  if (filters.q) {
    const text = skill.text?.toLowerCase() ?? "";
    // Every word, in any order, so "review code" finds "Code review".
    if (!filters.q.toLowerCase().split(/\s+/).every((word) => text.includes(word))) return false;
  }
  return true;
}

/**
 * Why a filtered list came back empty, when the agent filter is the reason
 * (VIB-138). Chat apps cannot run a terminal or act on a cloud account, so a
 * category such as DevOps can have nothing for them, and a bare "no matches"
 * reads like missing data rather than a real limit. Null when the agent is
 * not a chat app or is not what emptied the list.
 */
export function emptyAgentReason(skills: readonly FilterableSkill[], filters: SkillFilters): string | null {
  const agent = SKILL_AGENTS.find((a) => a.id === filters.agent);
  if (!agent || agent.kind !== "upload") return null;
  const withoutAgent = skills.some((skill) => matchesSkillFilters(skill, { ...filters, agent: undefined }));
  if (!withoutAgent) return null;
  return `Every skill here needs a terminal or access to a cloud account, which ${agent.label} does not have. Try the same filters with Claude Code, Codex or Cursor.`;
}

/**
 * Count per category for the tiles, within the other active filters — so a
 * tile's number is what clicking it would show.
 */
export function categoryCounts(
  skills: readonly FilterableSkill[],
  filters: SkillFilters,
): Map<SkillCategory, number> {
  const counts = new Map<SkillCategory, number>();
  for (const skill of skills) {
    if (!skill.category || !matchesSkillFilters(skill, { ...filters, category: undefined })) continue;
    counts.set(skill.category, (counts.get(skill.category) ?? 0) + 1);
  }
  return counts;
}

/**
 * Install tabs for one skill, built from SKILL_AGENTS (VIB-225).
 *
 * The fourth generated block, after mcp_install, mcp_connect and cli_config.
 * Same argument each time: the per-agent facts have one home, and a guide
 * that hand-copies them becomes the stale copy.
 *
 * The two kinds of agent get genuinely different panels rather than a command
 * and an apology. A folder agent takes the skills CLI; a chat app takes a ZIP
 * through its own settings screen, and no command exists that would change
 * that.
 */
export function skillInstallTabs({
  owner,
  repo,
  skill = null,
  label = "Install it in",
  agents,
}: {
  owner: string;
  repo: string;
  /** One skill from a repo that holds several. Null installs the lot. */
  skill?: string | null;
  label?: string;
  /** Which agents to show, in order. Defaults to every one. */
  agents?: readonly string[];
}): TabsBlock {
  const ids = agents
    ? agents.map(toSkillAgent).filter((id): id is SkillAgentId => id !== undefined)
    : SKILL_AGENT_IDS;

  return {
    kind: "tabs",
    label,
    tabs: ids.map((id) => {
      /*
       * Widened to the declared type on the way in: `as const` narrows each
       * entry to its own literal shape, and only some of them carry a `note`,
       * so reading it off the union directly does not typecheck.
       */
      const agent: SkillAgent = SKILL_AGENTS.find((a) => a.id === id)!;
      const blocks: NestedBlock[] = [];

      if (agent.kind === "upload") {
        blocks.push({
          kind: "text",
          body: agent.steps.map((step, i) => `${i + 1}. ${step}`).join("\n"),
        });
      } else {
        blocks.push({
          kind: "code",
          language: "bash",
          code: agentInstallCommand({ owner, repo, skill }, agent.cliAgent),
          expected: `The skill's files written into ${cliInstallPath(agent)}. Run it with / and the skill's name.`,
        });
        blocks.push({
          kind: "text",
          body: `That puts it in ${cliInstallPath(agent)} for this project, committed if you commit it. Add --global to put it in ${cliInstallPath(agent, true)} for every project instead.`,
        });
      }

      if (agent.note) blocks.push({ kind: "callout", tone: "info", body: agent.note });
      blocks.push({ kind: "links", links: [{ label: `${agent.label} docs`, href: agent.docs }] });

      return { key: agent.id, title: agent.label, blocks };
    }),
  };
}
