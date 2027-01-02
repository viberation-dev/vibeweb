import assert from "node:assert/strict";
import { test } from "node:test";

import { averageTurnaround, listingInput, submissionChecks, suggestedPricing } from "./submissions.ts";
import { toolEditorSchema } from "./validation/tool.ts";

const tool = { kind: "tool", name: "Cline", url: "https://github.com/cline/cline", terms: "Freemium", manifest: null } as const;
const repo = { stars: 41200, pushedAt: null, license: "MIT", archived: false };
const warnings = (checks: { ok: boolean; text: string }[]) => checks.filter(({ ok }) => !ok).map(({ text }) => text);

test("a clean tool passes every check", () => {
  assert.deepEqual(warnings(submissionChecks(tool, "cline", [], repo)), []);
});

test("a listing with the same slug, link or name is named", () => {
  const listed = (row: object) => [{ slug: "other", name: "Other", outbound_url: "", ...row }];
  assert.match(warnings(submissionChecks(tool, "cline", listed({ slug: "cline" }), repo))[0], /already taken/);
  assert.match(
    warnings(submissionChecks(tool, "cline", listed({ outbound_url: "http://www.github.com/Cline/cline.git/?ref=x" }), repo))[0],
    /same link/,
  );
  assert.match(warnings(submissionChecks(tool, "cline", listed({ name: "CLINE" }), repo))[0], /same name/);
  // Tools with no link yet are not duplicates of anything.
  assert.deepEqual(warnings(submissionChecks(tool, "cline", listed({}), repo)), []);
});

test("plain http, archived and unconfirmed repositories are flagged", () => {
  assert.match(warnings(submissionChecks({ ...tool, url: "http://x.dev" }, "x", [], null))[0], /not https/);
  assert.match(warnings(submissionChecks(tool, "cline", [], { ...repo, archived: true }))[0], /archived/);
  assert.match(warnings(submissionChecks(tool, "cline", [], null))[0], /did not confirm/);
});

test("a skill is checked for its license and what it asks to do", () => {
  const skill = (allowed: string, terms = "MIT") =>
    ({ ...tool, kind: "skill", terms, manifest: `---\nname: x\n${allowed}\n---\nBody` }) as const;
  assert.deepEqual(warnings(submissionChecks(skill("allowed-tools: [Read, Grep]"), "x", [], repo)), []);
  assert.match(warnings(submissionChecks(skill("allowed-tools: [Read, Bash]"), "x", [], repo))[0], /any command/);
  assert.match(warnings(submissionChecks(skill("license: MIT"), "x", [], repo))[0], /Does not say/);
  assert.match(warnings(submissionChecks(skill("allowed-tools: [Read]", "Apache-2.0"), "x", [], repo))[0], /MIT, not Apache/);
  // A paste cut off before the frontmatter closes must not read as "asks for nothing".
  assert.match(warnings(submissionChecks({ ...skill(""), manifest: "---\nname: x" }, "x", [], repo))[0], /could not be read/);
});

test("pricing is only filled in when the sender's words settle it", () => {
  assert.equal(suggestedPricing({ kind: "tool", terms: "Paid" }), "Paid");
  assert.equal(suggestedPricing({ kind: "tool", terms: "Free or open source" }), "");
  assert.equal(suggestedPricing({ kind: "skill", terms: "MIT" }), "Open source");
});

test("turnaround averages decided submissions only", () => {
  const sent = "2027-01-01T00:00:00Z";
  const after = (hours: number) => ({ createdAt: sent, decidedAt: new Date(Date.parse(sent) + hours * 3_600_000).toISOString() });
  assert.equal(averageTurnaround([{ createdAt: sent, decidedAt: null }]), null);
  assert.equal(averageTurnaround([after(2), after(6), { createdAt: sent, decidedAt: null }]), "4h");
  assert.equal(averageTurnaround([after(0.5)]), "30 min");
  assert.equal(averageTurnaround([after(72)]), "3d");
});

test("an approved submission is a listing the tools editor accepts", () => {
  const sent = { name: "Cline", url: "https://cline.bot", description: "Writes code in your editor." };
  const edits = { slug: "cline", pricing: "", body: "" };
  const listed = toolEditorSchema.parse(listingInput({ ...sent, kind: "tool", agents: [] }, { ...edits, category: "ides" }));
  assert.equal(listed.category, "ides");
  assert.equal(listed.tagline, sent.description);
  assert.equal(listed.description, null);

  const skill = toolEditorSchema.parse(
    listingInput({ ...sent, kind: "skill", agents: ["claude-code"] }, { ...edits, category: "debugging" }),
  );
  assert.equal(skill.category, "skills");
  assert.equal(skill.skill_category, "debugging");
  assert.ok(skill.skill_agents_excluded.includes("codex"));
  assert.ok(!skill.skill_agents_excluded.includes("claude-code"));
});
