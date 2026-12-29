import assert from "node:assert/strict";
import { test } from "node:test";

import { isThinTool, MIN_TOOL_WORDS } from "./thin-tools.ts";

test("a tool is thin until its description reaches the word count", () => {
  const words = (n: number) => ({ description: Array(n).fill("word").join(" \n") });
  assert.equal(isThinTool({ description: null }), true);
  assert.equal(isThinTool({ description: "  " }), true);
  assert.equal(isThinTool(words(MIN_TOOL_WORDS - 1)), true);
  assert.equal(isThinTool(words(MIN_TOOL_WORDS)), false);
});
