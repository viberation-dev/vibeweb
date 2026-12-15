import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  agentInstallCommand,
  agentInstallPrompt,
  agentsFor,
  isCodingAgentsOnly,
  worksInSummary,
  categoryCounts,
  emptyAgentReason,
  matchesSkillFilters,
  SKILL_AGENT_IDS,
  SKILL_AGENTS,
  SKILL_CATEGORY_VALUES,
  skillInstallTabs,
  skillsHref,
  toSkillFilters,
} from "./skill-taxonomy.ts";

const migration = readFileSync(
  new URL("../supabase/migrations/20260913185959_tool_skill_category_agents.sql", import.meta.url),
  "utf8",
);

test("the lists match the migration's enum and CHECK, in order", () => {
  const enumBody = migration.match(/create type skill_category as enum \(([^)]*)\)/)![1];
  assert.deepEqual([...enumBody.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]), [...SKILL_CATEGORY_VALUES]);

  const checkBody = migration.match(/skill_agents_excluded <@ array\[([^\]]*)\]/)![1];
  assert.deepEqual([...checkBody.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]), [...SKILL_AGENT_IDS]);
});

test("every agent points at its vendor's docs over https, and folder agents name both folders", () => {
  for (const agent of SKILL_AGENTS) {
    assert.match(agent.docs, /^https:\/\//, agent.id);
    if (agent.kind === "folder") {
      assert.ok(!agent.projectPath.startsWith("/") && !agent.projectPath.startsWith("~"), agent.id);
      assert.ok(agent.personalPath.startsWith("~/"), agent.id);
    } else {
      assert.ok(agent.steps.length > 0, agent.id);
    }
  }
});

test("works everywhere unless marked", () => {
  assert.deepEqual(agentsFor([]), [...SKILL_AGENT_IDS]);
  assert.deepEqual(agentsFor(["chatgpt", "not-an-agent"]), SKILL_AGENT_IDS.filter((id) => id !== "chatgpt"));
});

test("per-agent command and prompt", () => {
  const one = { owner: "anthropics", repo: "skills", skill: "frontend-design" };
  assert.equal(
    agentInstallCommand(one, "antigravity"),
    "npx skills add https://github.com/anthropics/skills --skill frontend-design -a antigravity",
  );
  assert.equal(
    agentInstallCommand({ owner: "obra", repo: "superpowers", skill: null }, "codex"),
    "npx skills add https://github.com/obra/superpowers -a codex",
  );

  const prompt = agentInstallPrompt(one, { label: "Cursor", projectPath: ".cursor/skills" });
  assert.match(prompt, /"frontend-design" skill from https:\/\/github\.com\/anthropics\/skills/);
  assert.match(prompt, /into \.cursor\/skills\//);
  assert.match(prompt, /wait for me to confirm/);
});

test("filters: unknown values are dropped, and the URL round-trips", () => {
  assert.deepEqual(toSkillFilters({ category: "design_ui", agent: "cursor", creator: "Leonxlnx" }), {
    category: "design_ui",
    agent: "cursor",
    creator: "Leonxlnx",
  });
  assert.deepEqual(toSkillFilters({ category: "nope", agent: "vim", creator: "../x" }), {
    category: undefined,
    agent: undefined,
    creator: undefined,
  });
  assert.equal(skillsHref({}), "/skills");
  assert.equal(skillsHref({ category: "security", creator: "obra" }), "/skills?category=security&creator=obra");
});

test("matching and category counts respect the other filters", () => {
  const skills = [
    { category: "design_ui", agentsExcluded: [], creator: "nextlevelbuilder", useCases: ["design-ux"] },
    { category: "design_ui", agentsExcluded: ["chatgpt"], creator: "Leonxlnx", useCases: [] },
    { category: "planning_workflow", agentsExcluded: [], creator: "obra", useCases: [] },
    { category: null, agentsExcluded: [], creator: null, useCases: [] },
  ] as const;

  assert.equal(matchesSkillFilters(skills[1], { agent: "chatgpt" }), false);
  assert.equal(matchesSkillFilters(skills[1], { creator: "leonxlnx" }), true);
  assert.equal(matchesSkillFilters(skills[3], { category: "design_ui" }), false);
  assert.equal(matchesSkillFilters(skills[0], { use: "design-ux" }), true);
  assert.equal(matchesSkillFilters(skills[1], { use: "design-ux" }), false);

  const all = categoryCounts(skills, {});
  assert.equal(all.get("design_ui"), 2);
  assert.equal(all.get("planning_workflow"), 1);

  // A tile's count is what clicking it would show under the other filters.
  const chatgpt = categoryCounts(skills, { agent: "chatgpt", category: "planning_workflow" });
  assert.equal(chatgpt.get("design_ui"), 1);
});

test("a skill that cannot run in a chat app is coding agents only", () => {
  assert.equal(isCodingAgentsOnly([]), false);
  assert.equal(isCodingAgentsOnly(["cursor"]), false);
  assert.equal(isCodingAgentsOnly(["claude-ai", "chatgpt"]), true);
  assert.equal(worksInSummary([]), "Every agent listed here, including Claude.ai and ChatGPT");
  assert.equal(
    worksInSummary(["claude-ai", "chatgpt"]),
    "Coding agents such as Claude Code, Codex and Cursor; not Claude.ai or ChatGPT",
  );
});

test("an empty chat-app filter explains itself, and only when the agent is the cause", () => {
  const skills = [
    { category: "devops_deploy", agentsExcluded: ["claude-ai", "chatgpt"], creator: "vercel-labs" },
    { category: "design_ui", agentsExcluded: [], creator: "anthropics" },
  ] as const;

  assert.match(emptyAgentReason(skills, { category: "devops_deploy", agent: "chatgpt" })!, /ChatGPT does not have/);
  // Folder agents run a terminal, so the limit is not the reason.
  assert.equal(emptyAgentReason(skills, { category: "devops_deploy", agent: "cursor" }), null);
  // Nothing matches even without the agent: the creator emptied it, not ChatGPT.
  assert.equal(emptyAgentReason(skills, { category: "devops_deploy", agent: "chatgpt", creator: "obra" }), null);
});

test("skill install tabs give a command to folder agents and steps to chat apps", () => {
  const tabs = skillInstallTabs({ owner: "anthropics", repo: "skills", skill: "frontend-design" });

  assert.deepEqual(
    tabs.tabs.map((tab) => tab.key),
    [...SKILL_AGENT_IDS],
  );

  const claude = tabs.tabs.find((tab) => tab.key === "claude-code")!;
  assert.ok(
    claude.blocks.some(
      (b) =>
        b.kind === "code" &&
        b.code ===
          "npx skills add https://github.com/anthropics/skills --skill frontend-design -a claude-code",
    ),
  );
  // And it says where that lands, plus how to put it everywhere instead.
  assert.ok(
    // [\s\S] rather than the `s` flag, which this tsconfig's target rejects.
    claude.blocks.some((b) => b.kind === "text" && /\.claude\/skills[\s\S]*--global/.test(b.body)),
  );

  // A chat app gets its real steps, not a command it cannot run.
  const chatgpt = tabs.tabs.find((tab) => tab.key === "chatgpt")!;
  assert.equal(chatgpt.blocks.filter((b) => b.kind === "code").length, 0);
  assert.match((chatgpt.blocks[0] as { body: string }).body, /^1\. /);

  // Every tab ends with a way out to the vendor's own docs.
  for (const tab of tabs.tabs) assert.equal(tab.blocks.at(-1)!.kind, "links");
});

test("a whole-repo install drops the --skill flag, and unknown agents are dropped", () => {
  const tabs = skillInstallTabs({ owner: "obra", repo: "superpowers", agents: ["codex", "nope"] });
  assert.deepEqual(tabs.tabs.map((t) => t.key), ["codex"]);
  assert.ok(
    tabs.tabs[0].blocks.some(
      (b) => b.kind === "code" && b.code === "npx skills add https://github.com/obra/superpowers -a codex",
    ),
  );
});
