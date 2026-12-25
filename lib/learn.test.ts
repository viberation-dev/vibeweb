import assert from "node:assert/strict";
import { test } from "node:test";

import {
  contentHref,
  contentPreview,
  contentTypeLabel,
  learnHref,
  LEARN_TYPE_VALUES,
  matchesLearnFilters,
  toContentPillar,
  toContentType,
} from "./learn.ts";

const CHEATSHEET_BODY = `git status                 what is actually changed right now
git diff                   what changed, line by line, unstaged
git add -p                 stage selected chunks, not whole files`;

const PROSE_BODY = `Vibe coding is building software by describing what you want.

That does not mean you stop thinking.`;

test("a cheatsheet preview is one line, not the whole collapsed table", () => {
  // Collapsing a cheatsheet's first paragraph runs every column together:
  // "git status what is actually changed right now git diff what changed…".
  assert.equal(
    contentPreview("cheatsheet", CHEATSHEET_BODY),
    "git status what is actually changed right now",
  );
});

test("prose still previews its opening paragraph", () => {
  assert.equal(
    contentPreview("article", PROSE_BODY),
    "Vibe coding is building software by describing what you want.",
  );
});

test("previews handle an empty or missing body", () => {
  assert.equal(contentPreview("article", null), null);
  assert.equal(contentPreview("article", "   "), null);
});

test("a long preview is truncated with an ellipsis", () => {
  const preview = contentPreview("article", "word ".repeat(80));
  assert.ok(preview);
  assert.ok(preview.length <= 160);
  assert.ok(preview.endsWith("…"));
});

test("a blocks-only guide previews its first text block", () => {
  // Guides authored as blocks have no `body`, and a card with no preview
  // line is a card with a hole in it.
  assert.equal(
    contentPreview("guide", null, [
      { kind: "callout", tone: "info", body: "Runs on your own machine." },
      {
        kind: "text",
        body: "Playwright MCP lets your agent drive a real browser.\n\nSecond paragraph.",
      },
    ]),
    "Playwright MCP lets your agent drive a real browser.",
  );
});

test("a body wins over blocks when both are present", () => {
  assert.equal(
    contentPreview("guide", "The stored body.", [{ kind: "text", body: "A block." }]),
    "The stored body.",
  );
});

test("blocks with no text block preview nothing", () => {
  assert.equal(
    contentPreview("guide", null, [
      { kind: "code", language: "bash", code: "npx @playwright/mcp@latest" },
    ]),
    null,
  );
  assert.equal(contentPreview("guide", null, "not an array"), null);
  assert.equal(contentPreview("guide", null, null), null);
});

test("the hub lists every content type except staff-facing role guides", () => {
  assert.ok(LEARN_TYPE_VALUES.includes("help_article"));
  assert.ok(!LEARN_TYPE_VALUES.includes("role_guide"));
});

test("untrusted params narrow to real values", () => {
  assert.equal(toContentType("guide"), "guide");
  // Listable types only — role_guide has a detail page but no filter chip.
  assert.equal(toContentType("role_guide"), undefined);
  assert.equal(toContentType("nonsense"), undefined);
  assert.equal(toContentType(undefined), undefined);
});

test("hrefs drop empty params", () => {
  assert.equal(learnHref({}), "/learn");
  assert.equal(learnHref({ type: "guide" }), "/learn?type=guide");
  assert.equal(learnHref({ level: "all" }), "/learn?level=all");
});

test("every content type has a display label", () => {
  assert.equal(contentTypeLabel("course_link"), "Course");
  assert.equal(contentTypeLabel("role_guide"), "Role guide");
});

test("the hub filters combine, and never hide a piece written for everyone", () => {
  const item = {
    type: "guide",
    pillar: "context_engineering",
    level: "intermediate",
    text: "Installing skills safely",
  } as const;
  const matches = (filters: object, piece: object = {}) =>
    matchesLearnFilters({ ...item, ...piece }, { query: "", ...filters });

  assert.ok(matches({}));
  assert.ok(matches({ type: "guide", pillar: "context_engineering", level: "intermediate" }));
  assert.ok(!matches({ type: "article" }));
  assert.ok(!matches({ pillar: "fundamentals" }));
  assert.ok(!matches({ level: "beginner" }));
  assert.ok(matches({ level: "beginner" }, { level: null }));
  assert.ok(matches({ query: "  SAFELY skills " }));
  assert.ok(!matches({ query: "skills python" }));
});

test("learnHref carries the pillar and drops it when cleared", () => {
  // The chip row builds every other control's URL, so a filter that vanished
  // when you changed the level would be a filter you cannot combine.
  assert.equal(learnHref({ pillar: "prompt_engineering" }), "/learn?pillar=prompt_engineering");
  assert.equal(
    learnHref({ type: "guide", pillar: "fundamentals", level: "expert" }),
    "/learn?type=guide&pillar=fundamentals&level=expert",
  );
  assert.equal(learnHref({ pillar: undefined }), "/learn");
});

test("an unknown ?pillar= is dropped rather than guessed", () => {
  assert.equal(toContentPillar("walkthroughs"), "walkthroughs");
  assert.equal(toContentPillar("Fundamentals"), undefined);
  assert.equal(toContentPillar(undefined), undefined);
});

test("contentHref sends announcements to the blog and everything else to learn", () => {
  assert.equal(contentHref("announcement", "ship-log"), "/blog/ship-log");
  assert.equal(contentHref("guide", "scope-spine"), "/learn/scope-spine");
  assert.equal(contentHref("help_article", "bookmarks"), "/learn/bookmarks");
  assert.equal(contentHref("role_guide", "seller"), "/learn/seller");
});
