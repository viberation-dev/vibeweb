import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ANNOUNCEMENT_KIND_VALUES, announcementKind } from "./announcement-kind.ts";
import { contentEditorSchema } from "./validation/content.ts";

const input = {
  announce_revision: null,
  clear_announcement: null,
  type: "announcement",
  title: "Viberation is live",
  slug: "viberation-is-live",
  body: "Hello",
  role_level: "",
  audience: "",
  pillar: "",
  status: "draft",
  announcement_kind: "changelog",
};

test("the database allows exactly the kinds the app offers", () => {
  const migration = readFileSync(
    new URL("../supabase/migrations/20270101130000_announcement_kind.sql", import.meta.url),
    "utf8",
  );
  const list = ANNOUNCEMENT_KIND_VALUES.map((kind) => `'${kind}'`).join(", ");
  assert.ok(migration.includes(`announcement_kind in (${list})`));
});

test("a post with no kind, or an unknown one, reads as a blog post", () => {
  assert.equal(announcementKind(null).value, "blog_post");
  assert.equal(announcementKind("nope").value, "blog_post");
  assert.equal(announcementKind("community").label, "Community");
});

test("only announcements save a kind", () => {
  const kept = contentEditorSchema.parse(input);
  assert.equal(kept.announcement_kind, "changelog");
  assert.equal("announcement_kind" in contentEditorSchema.parse({ ...input, type: "guide" }), false);
  // A form that never had the field must not wipe a saved kind.
  assert.equal("announcement_kind" in contentEditorSchema.parse({ ...input, announcement_kind: null }), false);
  assert.equal(contentEditorSchema.safeParse({ ...input, announcement_kind: "nope" }).success, false);
});
