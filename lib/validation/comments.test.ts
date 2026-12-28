import assert from "node:assert/strict";
import { test } from "node:test";

import { commentSchema } from "./comments.ts";

const base = {
  target_type: "content",
  target_id: "6f1c2c47-3d63-4c1e-9d0a-1d8d2f0f1a11",
  parent_id: "",
};

test("a line break counts once, as it does in the comment box", () => {
  const typed = "a\n".repeat(1999) + "bb";
  const sent = typed.replaceAll("\n", "\r\n");
  assert.equal(commentSchema.parse({ ...base, body: sent }).body, typed);
});

test("empty and over-long comments are refused", () => {
  assert.equal(commentSchema.safeParse({ ...base, body: "  \r\n " }).success, false);
  assert.equal(commentSchema.safeParse({ ...base, body: "a".repeat(4001) }).success, false);
});
