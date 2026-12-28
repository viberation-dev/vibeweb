import assert from "node:assert/strict";
import { test } from "node:test";

import { crawlTrimmed } from "./crawl-guard.ts";

const at = (path: string) => {
  const url = crawlTrimmed(new URL(path, "https://x.dev"));
  return url ? url.pathname + url.search : null;
};

test("a filter combination is trimmed to its most important filter", () => {
  assert.equal(
    at("/tools?category=desktop_apps&pricing=free&tag=windows&use=security"),
    "/tools?category=desktop_apps",
  );
  assert.equal(at("/tools?pricing=free&use=media&page=3"), "/tools?use=media");
});

test("several tags count as a combination; saved is dropped", () => {
  assert.equal(at("/tools?tag=design%2Cfrontend"), "/tools?tag=design");
  assert.equal(at("/tools?tag=frontend"), null);
  assert.equal(at("/tools?saved=1"), "/tools");
  assert.equal(at("/tools?saved=1&category=ides"), "/tools?category=ides");
});

test("one filter, a search or a sort is left alone", () => {
  assert.equal(at("/tools"), null);
  assert.equal(at("/tools?category=ides&sort=new&page=2"), null);
  assert.equal(at("/tools?q=agent&category=ides"), null);
});

test("model variants of a tool page fall back to the page", () => {
  assert.equal(at("/tools/qwen?model=qwen%2Fqwen3-coder"), "/tools/qwen");
  assert.equal(at("/tools/kimi-models?for=vision"), "/tools/kimi-models");
  assert.equal(at("/tools/qwen"), null);
  assert.equal(at("/tools/qwen/download?model=x"), null);
});

test("skills filter combinations are trimmed the same way", () => {
  assert.equal(
    at("/skills?agent=claude-code&creator=anthropic&category=frontend&use=media"),
    "/skills?category=frontend",
  );
  assert.equal(at("/skills?creator=anthropic&agent=claude-code"), "/skills?agent=claude-code");
  assert.equal(at("/skills?creator=anthropic&use=media"), "/skills?use=media");
});

test("one skills filter or a search is left alone", () => {
  assert.equal(at("/skills"), null);
  assert.equal(at("/skills?category=frontend"), null);
  assert.equal(at("/skills?category=frontend&agent="), null);
  assert.equal(at("/skills?q=review&agent=claude-code"), null);
});
