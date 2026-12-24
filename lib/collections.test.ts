import assert from "node:assert/strict";
import { test } from "node:test";

import { matchesCollection, monthLabel } from "./collections.ts";

const item = { category: "design", text: "Visual & Launch Video Studio Higgsfield" };

test("matchesCollection: category and every search word must match", () => {
  assert.ok(matchesCollection(item, { category: null, query: "" }));
  assert.ok(matchesCollection(item, { category: "design", query: " video LAUNCH " }));
  assert.ok(!matchesCollection(item, { category: "coding", query: "" }));
  assert.ok(!matchesCollection(item, { category: null, query: "video resend" }));
  assert.ok(!matchesCollection({ ...item, category: null }, { category: "design", query: "" }));
});

test("monthLabel does not shift across a timezone", () => {
  assert.equal(monthLabel("2026-12-01T00:00:00+00:00"), "Dec 2026");
});
