import assert from "node:assert/strict";
import { test } from "node:test";

import { compareMatrix, groupRows, hiddenLabels, markdownRow } from "./compare.ts";

const cursor = {
  category: "ides" as const,
  pricing_tier: "Freemium",
  platform: ["macos", "windows"],
  best_for: "beginner" as const,
  key_facts: [
    { label: "Paid plans from", value: "$20 a month" },
    { label: "Local models", value: "No" },
    { label: "Pricing", value: "a duplicate of the fixed row" },
  ],
};
const devin = {
  category: "ides" as const,
  pricing_tier: null,
  platform: [],
  best_for: null,
  key_facts: [
    { label: "Agent", value: "Devin Local" },
    { label: "Paid plans from", value: "$20 a month (Pro)" },
  ],
};

test("fixed rows first, then key facts in first-seen order", () => {
  const labels = compareMatrix([cursor, devin]).map((r) => r.label);
  assert.deepEqual(labels, [
    "Category",
    "Pricing",
    "Free tier",
    "Platform",
    "Best for",
    "Paid plans from",
    "Local models",
    "Agent",
  ]);
});

test("a side without a value says so instead of guessing", () => {
  const rows = new Map(compareMatrix([cursor, devin]).map((r) => [r.label, r]));
  assert.equal(rows.get("Pricing")?.values[1], "Not stated");
  assert.equal(rows.get("Local models")?.values[1], "Not stated");
  assert.equal(rows.get("Agent")?.values[0], "Not stated");
  assert.equal(rows.get("Paid plans from")?.values[1], "$20 a month (Pro)");
});

test("a key fact reusing a fixed label never prints twice", () => {
  const pricing = compareMatrix([cursor, devin]).filter((r) => r.label === "Pricing");
  assert.equal(pricing.length, 1);
  assert.equal(pricing[0].values[0], "Freemium");
});

test("a row neither side states is left out", () => {
  const bare = { ...devin, key_facts: [] };
  const labels = compareMatrix([bare, bare]).map((r) => r.label);
  assert.deepEqual(labels, ["Category"]);
});

test("compareMatrix takes more than two tools", () => {
  const rows = compareMatrix([cursor, devin, cursor]);
  const paid = rows.find((r) => r.label === "Paid plans from");
  assert.deepEqual(paid?.values, ["$20 a month", "$20 a month (Pro)", "$20 a month"]);
  const agent = rows.find((r) => r.label === "Agent");
  assert.deepEqual(agent?.values, ["Not stated", "Devin Local", "Not stated"]);
});

test("the open source row needs tags, and reads the tier as well", () => {
  const open = { ...cursor, tag_slugs: ["open-source"] };
  const closed = { ...devin, tag_slugs: [] };
  const row = compareMatrix([open, closed]).find((r) => r.label === "Open source");
  assert.deepEqual(row?.values, ["Yes", "No"]);
});

test("the stars row shows only when a tool has a count", () => {
  const labels = compareMatrix([{ ...cursor, stars: null }, devin]).map((r) => r.label);
  assert.ok(!labels.includes("GitHub stars"));
  const rows = compareMatrix([{ ...cursor, stars: "105.6K" }, devin]);
  assert.deepEqual(rows.find((r) => r.label === "GitHub stars")?.values, ["105.6K", "Not stated"]);
});

test("markdownRow keeps a value with pipes or line breaks in one cell", () => {
  assert.equal(
    markdownRow(["Plans", "Hobby | Pro", "a\nb", "C:\\x"]),
    "| Plans | Hobby \\| Pro | a b | C:\\\\x |",
  );
});

test("hiddenLabels reads one label per param, and the older joined form", () => {
  const labels = ["Pricing", "Free tier", "Free | Pro"];
  assert.deepEqual([...hiddenLabels(["Pricing", "Free | Pro"], labels)], ["Pricing", "Free | Pro"]);
  assert.deepEqual([...hiddenLabels(["Pricing|Free tier"], labels)], ["Pricing", "Free tier"]);
  assert.deepEqual([...hiddenLabels([], labels)], []);
});

test("groupRows orders listed rows and finds a home for unlisted ones", () => {
  const row = (label: string) => ({ label, values: ["x"] });
  const groups = groupRows(
    ["Category", "Agent", "Best for", "Free tier", "Seat price", "Pricing", "Open source"].map(row),
  );
  assert.deepEqual(
    groups.map((g) => [g.id, g.rows.map((r) => r.label)]),
    [
      ["pricing", ["Pricing", "Free tier", "Seat price"]],
      ["capabilities", ["Category", "Agent"]],
      ["fit", ["Open source", "Best for"]],
    ],
  );
});
