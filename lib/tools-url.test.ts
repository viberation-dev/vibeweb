import assert from "node:assert/strict";
import { test } from "node:test";

import {
  fromListingPath,
  fromToolPagePath,
  fromToolsListingPath,
  listingRewrites,
  parseTags,
  SKILL_CACHED_FILTERS,
  toggleTag,
  toolsListingRewrites,
} from "./tools-url.ts";

test("several tags share one ?tag=, sorted so a set is one URL", () => {
  assert.deepEqual(parseTags(" testing,react,,react "), ["react", "testing"]);
  assert.deepEqual(parseTags(undefined), []);
  assert.equal(toggleTag(undefined, "react"), "react");
  assert.equal(toggleTag("testing", "react"), "react,testing");
  assert.equal(toggleTag("react,testing", "react"), "testing");
  assert.equal(toggleTag("react", "react"), undefined);
});

test("one rewrite per filter set, and none of them serves a search", () => {
  const rules = toolsListingRewrites();
  assert.equal(rules.length, 64);
  assert.ok(rules.every((r) => r.missing.some((m) => m.key === "q")));
  // Saved tools are per reader, so ?saved=1 must never hit the shared cache.
  assert.ok(rules.every((r) => r.missing.some((m) => m.key === "saved")));
  assert.equal(rules[0].destination, "/tools/directory");
  assert.equal(rules[0].has.length, 0);
  // A slash would split the value across path segments, so it is not cached.
  const value = new RegExp(`^${rules[1].has[0].value}$`);
  assert.ok(value.test("ides") && !value.test("a/b"));
  // Every filter must be listed, or /tools?use=x matches the unfiltered rule.
  assert.ok(rules[0].missing.some((m) => m.key === "use"));
  assert.equal(
    rules[63].destination,
    "/tools/directory/category/:category/tag/:tag/use/:use/sort/:sort/pricing/:pricing/page/:page",
  );
});

test("the listing path reads back into the filters, unknown keys dropped", () => {
  assert.deepEqual(
    fromToolsListingPath(["category", "ides", "junk", "x", "page", "2"]),
    {
      category: "ides",
      page: "2",
    },
  );
  assert.deepEqual(fromToolsListingPath(["tag", "design%2Cfrontend"]), {
    tag: "design,frontend",
  });
  assert.deepEqual(fromToolsListingPath(["tag", "%E0%A4%A"]), {
    tag: "%E0%A4%A",
  });
  assert.deepEqual(fromToolsListingPath(), {});
  assert.deepEqual(fromToolsListingPath(["tag"]), {});
});

test("/skills rewrites only filtered URLs, and the path reads back", () => {
  const rules = listingRewrites("/skills", SKILL_CACHED_FILTERS, [], { includeBare: false });
  assert.equal(rules.length, 2 ** SKILL_CACHED_FILTERS.length - 1);
  assert.ok(rules.every((rule) => rule.has.length > 0));
  const both = rules.find((rule) => rule.has.length === 2 && rule.has[0].key === "category" && rule.has[1].key === "use");
  assert.equal(both?.destination, "/skills/directory/category/:category/use/:use");
  assert.deepEqual(
    fromListingPath(SKILL_CACHED_FILTERS, ["category", "design_ui", "use", "a%2Cb", "page", "2"]),
    { category: "design_ui", use: "a,b" },
  );
});

test("a tool page's model pick reads back, slash and all", () => {
  assert.deepEqual(fromToolPagePath(["for", "agents", "model", "anthropic", "claude-opus-5"]), {
    for: "agents",
    model: "anthropic/claude-opus-5",
  });
  assert.deepEqual(fromToolPagePath(["model", "openai%2Fgpt-6"]), { for: undefined, model: "openai/gpt-6" });
  assert.deepEqual(fromToolPagePath([]), { for: undefined, model: undefined });
});
