import assert from "node:assert/strict";
import { test } from "node:test";

import { splitWriteUp } from "./tool-write-up.ts";

test("the first paragraph is the intro, the rest is the write-up", () => {
  assert.deepEqual(splitWriteUp("One.\n\nTwo.\n\n\nThree."), { intro: "One.", rest: ["Two.", "Three."] });
  assert.deepEqual(splitWriteUp("One.\r\n\r\nTwo.\r\n"), { intro: "One.", rest: ["Two."] });
});

test("a single paragraph stays whole, line breaks included", () => {
  assert.deepEqual(splitWriteUp("One.\nStill one."), { intro: "One.\nStill one.", rest: [] });
  assert.deepEqual(splitWriteUp(null), { intro: null, rest: [] });
  assert.deepEqual(splitWriteUp(" \n\n "), { intro: null, rest: [] });
});
