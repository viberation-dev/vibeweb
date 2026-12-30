import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { TEMPLATE_TYPE_IDS, composerFor, composerHref, unfilledBlank } from "./content-templates.ts";
import { comparisonEditorSchema } from "./validation/comparison.ts";
import { contentTemplateSchema } from "./validation/content-template.ts";

const migration = readFileSync(
  new URL("../supabase/migrations/20261231090000_content_templates.sql", import.meta.url),
  "utf8",
);

test("the database allows exactly the types the app offers", () => {
  const list = TEMPLATE_TYPE_IDS.map((id) => `'${id}'`).join(", ");
  assert.ok(migration.includes(`array[${list}]`));
  assert.ok(migration.includes(`content_type in (${list})`));
});

test("a template opens in the first attached type that has an editor", () => {
  assert.equal(composerFor(["collections"]), null);
  assert.equal(composerFor(["collections", "comparisons"])?.id, "comparisons");
  assert.equal(composerHref("/a/new", "x"), "/a/new?template=x");
  assert.equal(composerHref("/a/new?type=b", "x"), "/a/new?type=b&template=x");
});

test("only double brackets count as a blank", () => {
  assert.equal(unfilledBlank("Pick [[first tool]] today"), "[[first tool]]");
  assert.equal(unfilledBlank("arr[0], [a link] and [[ -f x ]"), null);
  assert.equal(unfilledBlank(null), null);
});

test("a comparison is not published with a blank left in, but can be a draft", () => {
  const input = {
    tool_a_id: "0b9d7a52-6a5e-4c43-9a0e-3f0f6f6d9c11",
    tool_b_id: "0b9d7a52-6a5e-4c43-9a0e-3f0f6f6d9c12",
    intro: "Pick [[first tool]].",
    pick_a: "You a.",
    pick_b: "You b.",
    models_a: "",
    models_b: "",
  };
  assert.equal(comparisonEditorSchema.safeParse({ ...input, published: "on" }).success, false);
  assert.equal(comparisonEditorSchema.safeParse({ ...input, published: "" }).success, true);
});

test("a template is trimmed, and its types are known and not repeated", () => {
  const input = { name: " A ", description: "", body: "x\r\ny\n", types: ["learn", "learn"] };
  assert.deepEqual(contentTemplateSchema.parse(input), {
    name: "A",
    description: "",
    body: "x\ny",
    types: ["learn"],
  });
  assert.equal(contentTemplateSchema.safeParse({ ...input, types: ["pages"] }).success, false);
  assert.equal(contentTemplateSchema.safeParse({ ...input, body: "  " }).success, false);
});
