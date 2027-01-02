import { test } from "node:test";
import assert from "node:assert/strict";

import { filterModeration, queueFrom, submissionChecks, type ModerationItem } from "./moderation.ts";

const item = (over: Partial<ModerationItem>): ModerationItem => ({
  kind: "comment",
  id: "1",
  kindLabel: "Reader comment",
  title: "Comment on Cursor",
  body: "Very helpful",
  meta: "By Ann",
  status: "approved",
  statusLabel: "Visible",
  at: "2027-01-01T00:00:00Z",
  facts: [],
  checks: [],
  ...over,
});
const items = [item({}), item({ id: "2", kind: "testimonial", status: "pending", body: "Saved me hours" })];
const ids = (list: ModerationItem[]) => list.map((entry) => entry.id);

test("queue, status and search narrow together", () => {
  assert.deepEqual(ids(filterModeration(items, "all", "all", " ")), ["1", "2"]);
  assert.deepEqual(ids(filterModeration(items, "testimonial", "pending", "HOURS")), ["2"]);
  assert.deepEqual(ids(filterModeration(items, "comment", "pending", "")), []);
});

test("an unknown queue shows everything", () => {
  assert.equal(queueFrom("comment"), "comment");
  assert.equal(queueFrom("nope"), "all");
  assert.equal(queueFrom(["comment"]), "all");
});

test("a submission already listed fails its check, whatever the link's spelling", () => {
  const listed = [{ slug: "taste", outbound_url: "https://www.example.com/taste/" }];
  const oks = (url: string, slug: string) => submissionChecks({ url, slug }, listed).map((c) => c.ok);
  assert.deepEqual(oks("https://example.com/new", "new"), [true, true]);
  assert.deepEqual(oks("http://example.com/Taste", "other"), [false, false]);
  assert.deepEqual(oks("https://example.com/new", "taste"), [true, false]);
});
