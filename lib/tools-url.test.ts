import assert from "node:assert/strict";
import { test } from "node:test";

import {
  changeFilters,
  fromListingPath,
  fromToolPagePath,
  fromToolsListingPath,
  listingRewrites,
  parseTags,
  SKILL_CACHED_FILTERS,
  toolPagePath,
  toolsHref,
  toolsListingRedirects,
  toolsListingRewrites,
} from "./tools-url.ts";

test("several tags share one ?tag=, sorted so a set is one URL", () => {
  assert.deepEqual(parseTags(" testing,react,,react "), ["react", "testing"]);
  assert.deepEqual(parseTags(undefined), []);
  assert.equal(changeFilters({}, { addTag: "react" }).tag, "react");
  assert.equal(changeFilters({ tag: "testing" }, { addTag: "react" }).tag, "react,testing");
  assert.equal(changeFilters({ tag: "react,testing" }, { removeTag: "react" }).tag, "testing");
  assert.equal(changeFilters({ tag: "react" }, { removeTag: "react" }).tag, undefined);
});

test("a second filter choice keeps the first", () => {
  const pricing = changeFilters({ sort: "name" }, { pricing: "free" });
  const both = changeFilters(pricing, { category: "ides", use: null });
  assert.equal(toolsHref(both), "/tools?category=ides&sort=name&pricing=free");
  assert.equal(toolsHref(changeFilters(both, { pricing: null })), "/tools?category=ides&sort=name");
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

test("the internal listing address redirects to /tools with its filters", () => {
  const rules = toolsListingRedirects();
  assert.equal(rules.length, 64);
  assert.deepEqual(rules[0], { source: "/tools/directory", destination: "/tools", permanent: true });
  assert.ok(
    rules.some(
      (r) =>
        r.source === "/tools/directory/category/:category/page/:page" &&
        r.destination === "/tools?category=:category&page=:page",
    ),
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

test("/skills is cached per filter set but never for a search, and the path reads back", () => {
  const rules = listingRewrites("/skills", SKILL_CACHED_FILTERS, ["q"]);
  assert.equal(rules.length, 2 ** SKILL_CACHED_FILTERS.length);
  assert.ok(rules.every((rule) => rule.missing.some((m) => m.key === "q")));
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
  const segments = (path: string) => path.split("/directory/")[1].split("/");
  assert.deepEqual(fromToolPagePath(segments(toolPagePath("/tools/gpt", "openai/gpt-6:free", "vision"))), {
    for: "vision",
    model: "openai/gpt-6:free",
  });
  assert.deepEqual(fromToolPagePath(segments(toolPagePath("/tools/gpt", "openai/gpt-6"))), {
    for: undefined,
    model: "openai/gpt-6",
  });
});
