import { test } from "node:test";
import assert from "node:assert/strict";

import { timeAgo } from "./time-ago.ts";

const now = new Date("2026-12-23T12:00:00Z");

test("picks the largest whole unit", () => {
  assert.equal(timeAgo("2026-12-23T11:59:30Z", now), "just now");
  assert.match(timeAgo("2026-12-23T11:50:00Z", now), /^10\s?m/);
  assert.match(timeAgo("2026-12-23T10:00:00Z", now), /^2\s?h/);
  // 47 hours is one whole day, but two calendar days back: not "yesterday".
  assert.match(timeAgo("2026-12-21T13:00:00Z", now), /^1\s?d/);
  assert.match(timeAgo("2026-12-03T12:00:00Z", now), /^20/);
});

test("a clock slightly ahead is not a future date", () => {
  assert.equal(timeAgo("2026-12-23T12:00:05Z", now), "just now");
});
