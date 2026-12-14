import assert from "node:assert/strict";
import { test } from "node:test";

import {
  adSlotsFromForm,
  isAdSlotOn,
  parseAdSlots,
  splitAfterParagraph,
} from "./ad-slots.ts";

test("slots are on unless stored as false", () => {
  assert.equal(isAdSlotOn({}, "blog-post-end"), true);
  assert.equal(isAdSlotOn(null, "blog-post-end"), true);
  assert.equal(isAdSlotOn({ "blog-post-end": false }, "blog-post-end"), false);
  assert.equal(isAdSlotOn({ "blog-post-end": "no" }, "blog-post-end"), true);
  assert.deepEqual(parseAdSlots({ junk: false, "tool-detail-sidebar": true }), {
    "tool-detail-sidebar": true,
  });
});

test("form maps unticked boxes to false", () => {
  const ticked = new Set(["ad_slot_blog-post-end"]);
  const out = adSlotsFromForm({ has: (n) => ticked.has(n) });
  assert.equal(out["blog-post-end"], true);
  assert.equal(out["tools-index-rows"], false);
});

test("splits after the nth paragraph and keeps the text", () => {
  const body = "a\n\nb\n\nc\n\nd\n\ne";
  const [head, tail] = splitAfterParagraph(body, 3);
  assert.equal(head, "a\n\nb\n\nc");
  assert.equal(tail, "d\n\ne");
  assert.deepEqual(splitAfterParagraph("a\n\nb", 3), ["a\n\nb", ""]);
});
