import assert from "node:assert/strict";
import { test } from "node:test";

import { LANDING_GROUPS, TRACKS, WORKBENCH } from "./landing.ts";
import { TOOL_CATEGORIES } from "./tool-categories.ts";

test("every category sits in exactly one homepage group", () => {
  // A category in none would vanish from the homepage when a pill is pressed.
  assert.deepEqual(
    LANDING_GROUPS.flatMap((group) => group.categories).sort(),
    TOOL_CATEGORIES.map((category) => category.value).sort(),
  );
});

test("homepage copy has no em dashes", () => {
  assert.doesNotMatch(JSON.stringify([LANDING_GROUPS, WORKBENCH, TRACKS]), /—/);
});
