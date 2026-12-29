import assert from "node:assert/strict";
import { test } from "node:test";

import { aboutMilestones, LISTING_STAGES, monthLabel } from "./about.ts";
import { topicId } from "./validation/contact.ts";

test("every milestone comes from a changelog entry, newest first", () => {
  // Throws when an entry has been renamed or removed.
  const dates = aboutMilestones().map((milestone) => milestone.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("about copy has no em dashes", () => {
  assert.doesNotMatch(JSON.stringify([LISTING_STAGES, aboutMilestones()]), /—/);
});

test("Report a mistake opens the contact form on that topic", () => {
  const stage = LISTING_STAGES.find((item) => item.id === "correct");
  assert.equal(stage?.href, `/contact#${topicId("correction")}`);
});

test("a milestone's month does not depend on the reader's time zone", () => {
  assert.equal(monthLabel("2026-10-01"), "Oct 2026");
});
