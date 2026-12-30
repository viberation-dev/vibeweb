import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isFrontmatterCut,
  parseSkillBody,
  parseSkillFrontmatter,
  plainInline,
  scriptFiles,
  SKILL_EXCERPT,
  skillAccess,
  skillExcerpt,
  skillMdCandidates,
  splitTools,
} from "./skill-md.ts";

test("frontmatter: quoted, nested and folded values", () => {
  const facts = parseSkillFrontmatter(
    [
      "---",
      "name: go-docs",
      "description: >",
      "  Folded over",
      "  two lines",
      'compatibility: "Needs Go: 1.22"',
      "license: MIT",
      "metadata:",
      "  author: someone",
      '  version: "1.3.2"',
      "allowed-tools: Read Edit Bash(go doc *)",
      "---",
      "# Body",
    ].join("\r\n"),
  );
  assert.deepEqual(facts, {
    name: "go-docs",
    version: "1.3.2",
    license: "MIT",
    compatibility: "Needs Go: 1.22",
    allowedTools: ["Read", "Edit", "Bash(go doc *)"],
  });
});

test("excerpt: body only, cut at a line or a word, whole when short", () => {
  assert.deepEqual(skillExcerpt("---\nname: x\n---\n# Hi\n"), { text: "# Hi", cut: false });
  const lines = skillExcerpt(`${"a".repeat(400)}\n${"b".repeat(400)}`);
  assert.deepEqual(lines, { text: "a".repeat(400), cut: true });
  const heading = skillExcerpt(`${"a".repeat(400)}\n\n## Next\n${"b".repeat(400)}`);
  assert.equal(heading.text, "a".repeat(400));
  const words = skillExcerpt("word ".repeat(400));
  assert.ok(words.cut && words.text.length <= SKILL_EXCERPT && words.text.endsWith("word"));
});

test("no frontmatter, or no allowed-tools, reads as unknown rather than none", () => {
  assert.equal(parseSkillFrontmatter("# Just a heading").name, null);
  assert.equal(parseSkillFrontmatter("---\nname: x\n---\n").allowedTools, null);
});

test("tools split on commas or spaces, never inside a pattern", () => {
  assert.deepEqual(splitTools("Bash(npx shadcn@latest *), Bash(a, b)"), ["Bash(npx shadcn@latest *)", "Bash(a, b)"]);
  assert.deepEqual(splitTools("[Read, Grep]"), ["Read", "Grep"]);
  assert.deepEqual(parseSkillFrontmatter("---\nallowed-tools:\n  - Read\n  - Bash\n---").allowedTools, ["Read", "Bash"]);
});

test("access groups tools and calls out an unrestricted shell", () => {
  assert.deepEqual(skillAccess(["Read", "Grep", "Bash", "mcp__x__y"]), [
    { kind: "read", title: "Read and search files", scope: "Read, Grep" },
    { kind: "run", title: "Run terminal commands", scope: "any command" },
    { kind: "other", title: "Use other tools", scope: "mcp__x__y" },
  ]);
  assert.equal(skillAccess(["Bash(git diff *)"])[0].scope, "git diff *");
});

test("scripts are the files an agent could run", () => {
  assert.deepEqual(scriptFiles([{ path: "SKILL.md" }, { path: "scripts/a.py" }, { path: "ref/b.md" }]), ["scripts/a.py"]);
});

test("a script without a known extension still counts in a scripts folder", () => {
  const paths = ["scripts/deploy", "bin/run", "tools/x.php", "scripts/README.md", "scripts/LICENSE", "scripts/.gitkeep", "docs/notes"];
  assert.deepEqual(scriptFiles(paths.map((path) => ({ path }))), ["scripts/deploy", "bin/run", "tools/x.php"]);
});

test("a wildcard shell reads as any command", () => {
  for (const tool of ["Bash(*)", "Bash(:*)", "Bash()"]) assert.equal(skillAccess([tool])[0].scope, "any command", tool);
});

test("YAML comments are not values", () => {
  const tools = (yaml: string) => parseSkillFrontmatter(`---\n${yaml}\n---\n`).allowedTools;
  assert.deepEqual(tools("allowed-tools: Read # Bash is not needed"), ["Read"]);
  assert.deepEqual(tools("allowed-tools: # reading only\n  # a note\n  - Read # why\n  - Grep"), ["Read", "Grep"]);
  assert.deepEqual(tools('allowed-tools: ["Read", "Grep"] # both'), ["Read", "Grep"]);
  assert.equal(parseSkillFrontmatter('---\nlicense: "C # licence"\ncompatibility: C#\n---').license, "C # licence");
  assert.equal(parseSkillFrontmatter("---\ncompatibility: C#\n---").compatibility, "C#");
  assert.equal(parseSkillFrontmatter("---\ncompatibility: >\n  Needs # one\n---").compatibility, "Needs # one");
});

test("a preview that stops inside the frontmatter is not a file without tools", () => {
  assert.ok(isFrontmatterCut("---\nname: x\ndescription: long"));
  assert.ok(!isFrontmatterCut("---\nname: x\n---\nBody"));
  assert.ok(!isFrontmatterCut("# No frontmatter"));
});

test("of several copies, the one the skills CLI installs comes first", () => {
  assert.deepEqual(
    skillMdCandidates(["deprecated/qa/SKILL.md", ".claude/skills/qa/SKILL.md", "skills/dev/qa/SKILL.md"], "qa").map((c) => c.path),
    ["skills/dev/qa/SKILL.md", ".claude/skills/qa/SKILL.md", "deprecated/qa/SKILL.md"],
  );
});

test("a skill's folder: exact first, then a maker's prefix, then the root", () => {
  const paths = ["SKILL.md", "skills/composition-patterns/SKILL.md", "skills/zzz/SKILL.md", "README.md"];
  assert.deepEqual(skillMdCandidates(paths, "vercel-composition-patterns").map((c) => c.path), [
    "skills/composition-patterns/SKILL.md",
    "SKILL.md",
  ]);
  assert.deepEqual(skillMdCandidates(["a/b/c/qa/SKILL.md", "skills/qa/SKILL.md"], "qa")[0], {
    path: "skills/qa/SKILL.md",
    exact: true,
  });
});

test("body: headings, lists, code and tables become blocks; links become words", () => {
  const body = parseSkillBody(
    "---\nname: x\n---\n# Title\n\nSome **bold** [link](https://evil.example) text\nwrapped.\n\n1. One\n   more\n2. Two\n\n- a\n\n```bash\nnpm i\n```\n|a|b|\n|-|-|\n\n<script>alert(1)</script>",
  );
  assert.deepEqual(body, [
    { kind: "heading", level: 1, text: "Title" },
    { kind: "paragraph", text: "Some bold link text wrapped." },
    { kind: "list", ordered: true, start: 1, items: ["One more", "Two"] },
    { kind: "list", ordered: false, start: 1, items: ["a"] },
    { kind: "code", code: "npm i" },
    { kind: "code", code: "|a|b|\n|-|-|" },
    { kind: "paragraph", text: "<script>alert(1)</script>" },
  ]);
});

test("a preview cut inside a fence keeps its code", () => {
  assert.deepEqual(parseSkillBody("```\nhalf"), [{ kind: "code", code: "half" }]);
});

test("emphasis marks inside code are left alone", () => {
  assert.equal(plainInline("run `a **b** c` *now*"), "run `a **b** c` now");
});
