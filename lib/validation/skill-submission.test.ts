import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { SKILL_AGENT_IDS } from "../skill-taxonomy.ts";
import { skillSubmissionSchema } from "./skill-submission.ts";

const valid = {
  name: " Tailwind Token Guard ",
  url: "https://github.com/org/skill",
  category: "design_ui",
  license: "MIT",
  agents: ["claude-code", "cursor"],
  description: "Catches hardcoded hex values.",
  manifest: "  ",
  email: "",
};

test("a valid submission parses, with blanks as null", () => {
  const parsed = skillSubmissionSchema.parse(valid);
  assert.equal(parsed.name, "Tailwind Token Guard");
  assert.equal(parsed.manifest, null);
  assert.equal(parsed.email, null);
});

test("unusable fields are refused", () => {
  for (const bad of [
    { name: " " },
    { url: "javascript:alert(1)" },
    { category: "nope" },
    { license: "Proprietary" },
    { agents: [] },
    { agents: ["made-up"] },
    { description: "short" },
    { manifest: "x".repeat(8001) },
    { email: "a@b.com\nBcc: c@d.com" },
  ]) {
    assert.ok(!skillSubmissionSchema.safeParse({ ...valid, ...bad }).success, JSON.stringify(bad));
  }
});

test("the table accepts every agent the form offers", () => {
  const sql = readFileSync("supabase/migrations/20270101090000_skill_submissions.sql", "utf8");
  for (const id of SKILL_AGENT_IDS) assert.ok(sql.includes(`'${id}'`), id);
});
