import assert from "node:assert/strict";
import { test } from "node:test";

import { suggestionMessage, toolSuggestionSchema } from "./tool-suggestion.ts";

const valid = {
  name: "Bolt",
  url: "https://bolt.new",
  category: "App Builders",
  pricing: "Freemium",
  description: "Builds full-stack apps from a prompt.",
  email: "",
};

test("a complete suggestion parses and reads as a message", () => {
  const parsed = toolSuggestionSchema.parse(valid);
  assert.equal(parsed.email, null);
  assert.match(suggestionMessage(parsed), /^Tool: Bolt\nLink: https:\/\/bolt\.new\nCategory: App Builders/);
});

test("only http and https links are accepted", () => {
  for (const url of ["javascript:alert(1)", "ftp://x.com", "bolt.new"]) {
    assert.ok(!toolSuggestionSchema.safeParse({ ...valid, url }).success, url);
  }
});

test("blank name, short description and unknown pricing are rejected", () => {
  assert.ok(!toolSuggestionSchema.safeParse({ ...valid, name: "  " }).success);
  assert.ok(!toolSuggestionSchema.safeParse({ ...valid, description: "ok" }).success);
  assert.ok(!toolSuggestionSchema.safeParse({ ...valid, pricing: "Cheap" }).success);
});
