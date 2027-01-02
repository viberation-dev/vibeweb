import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { COLLECTION_CATEGORIES } from "../collections.ts";
import { collectionEditorSchema, SUMMARY_MAX } from "./collection.ts";

const A = "0b9d7a52-6a5e-4c43-9a0e-3f0f6f6d9c11";
const B = "0b9d7a52-6a5e-4c43-9a0e-3f0f6f6d9c12";
const valid = {
  title: " My stack ",
  slug: "My-Stack",
  category: "coding",
  status: "published",
  description: "For builders.",
  body_html: "<p>For builders.</p>",
  text: "For builders.",
  tool_ids: [B, A, B],
};

test("a valid collection parses, keeping tool order and dropping repeats", () => {
  const data = collectionEditorSchema.parse(valid);
  assert.equal(data.title, "My stack");
  assert.equal(data.slug, "my-stack");
  assert.deepEqual(data.tool_ids, [B, A]);
  assert.equal(data.is_spotlight, false);
  assert.equal(data.noindex, false);
  assert.equal(data.cover_image, null);
  assert.ok(!("text" in data));
});

test("a template's blank anywhere in the guide stops publishing, not a draft", () => {
  const text = "For builders.\n\n[[How the pieces fit.]]";
  assert.equal(collectionEditorSchema.safeParse({ ...valid, text }).success, false);
  assert.ok(collectionEditorSchema.safeParse({ ...valid, text, status: "draft" }).success);
});

test("a draft can't take the spotlight", () => {
  const spotlight = { ...valid, is_spotlight: "on" };
  assert.ok(collectionEditorSchema.safeParse(spotlight).success);
  assert.equal(collectionEditorSchema.safeParse({ ...spotlight, status: "draft" }).success, false);
});

test("a summary too long for a card is refused", () => {
  const description = "x".repeat(SUMMARY_MAX + 1);
  assert.equal(collectionEditorSchema.safeParse({ ...valid, description }).success, false);
});

test("covers come from the media library or public/", () => {
  assert.ok(collectionEditorSchema.safeParse({ ...valid, cover_image: "/images/a.webp" }).success);
  assert.equal(
    collectionEditorSchema.safeParse({ ...valid, cover_image: "https://example.com/a.webp" }).success,
    false,
  );
});

test("the categories are the ones the database allows", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/20261224090000_collection_categories.sql", import.meta.url),
    "utf8",
  );
  assert.ok(sql.includes(`category in (${COLLECTION_CATEGORIES.map((c) => `'${c.value}'`).join(", ")})`));
});
