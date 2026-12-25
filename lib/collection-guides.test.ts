import assert from "node:assert/strict";
import { test } from "node:test";

import { COLLECTION_GUIDES } from "./collection-guides.ts";

test("every guide is complete and its next collection exists", () => {
  for (const [slug, guide] of Object.entries(COLLECTION_GUIDES)) {
    const tools = guide.steps.tools.map((tool) => tool.slug);
    assert.ok(tools.length === 3 || tools.length === 4, `${slug}: the grid takes 3 or 4 steps`);
    assert.equal(new Set(tools).size, tools.length, `${slug}: repeated tool`);
    assert.ok(guide.checklist.items.length >= 3, `${slug}: short checklist`);
    assert.notEqual(guide.next.slug, slug, `${slug}: next is itself`);
    assert.ok(COLLECTION_GUIDES[guide.next.slug], `${slug}: next is unknown`);
  }
});

test("copy rules: no em dashes, and no blanks in a prompt with no hints", () => {
  for (const [slug, guide] of Object.entries(COLLECTION_GUIDES)) {
    assert.doesNotMatch(JSON.stringify(guide), /—/, slug);
    assert.doesNotMatch(guide.prompt.text, /\[[^\]]+\]/, slug);
  }
});
