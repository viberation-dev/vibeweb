import assert from "node:assert/strict";
import { test } from "node:test";

import { auditPrompt, includedMedia, layoutArticle, linkKind, timecode } from "./article-layout.ts";
import { articleOutline } from "./article-outline.ts";
import { toGuideBlocks } from "./validation/guide.ts";

const guide = toGuideBlocks([
  { kind: "text", body: "Intro" },
  { kind: "heading", title: "One" },
  { kind: "text", body: "a" },
  { kind: "heading", level: 3, title: "One a" },
  { kind: "prompt", label: "Try", prompt: "x" },
  { kind: "heading", title: "Two" },
  {
    kind: "prompt",
    label: "Try",
    prompt: "x",
    prompts: [
      { title: "A", prompt: "x" },
      { title: "B", prompt: "y" },
    ],
  },
  { kind: "figure", src: "/images/a.webp", alt: "A", title: "Diagram" },
  { kind: "links", links: [{ label: "Next", href: "/learn/next" }] },
])!;

test("sections follow level-2 headings, and closing links become related", () => {
  const { sections, related, ids } = layoutArticle(guide, articleOutline(guide));
  assert.deepEqual(sections.map((s) => [s.id, s.blocks.length]), [
    [null, 1],
    ["one", 3],
    ["two", 2],
  ]);
  assert.deepEqual(related.map((l) => l.href), ["/learn/next"]);
  assert.equal(ids.get(guide[3]), "one-a");
});

test("links in the middle of a guide stay where they were written", () => {
  const blocks = toGuideBlocks([
    { kind: "links", links: [{ label: "Next", href: "/learn/next" }] },
    { kind: "text", body: "After" },
  ])!;
  const { sections, related } = layoutArticle(blocks, []);
  assert.equal(related.length, 0);
  assert.equal(sections[0].blocks.length, 2);
});

test("prompts are counted across the guide and listed once", () => {
  const { sections } = layoutArticle(guide, articleOutline(guide));
  assert.deepEqual(includedMedia(sections), [
    { kind: "prompts", label: "Prompts to copy", detail: "3 prompts", id: "one" },
    { kind: "diagram", label: "Diagram", detail: "Zoomable", id: "two" },
  ]);
});

test("an audit insert needs every one of its toggles", () => {
  const prompt = {
    title: "A",
    prompt: "List them.{both} Change nothing.",
    inserts: [{ slot: "{both}", when: ["read", "write"], body: " Flag pairs." }],
  };
  assert.equal(auditPrompt(prompt, new Set(["read"])), "List them. Change nothing.");
  assert.equal(auditPrompt(prompt, new Set(["read", "write"])), "List them. Flag pairs. Change nothing.");
});

test("an audit block that names a missing toggle or slot is rejected", () => {
  const audit = (over: object) =>
    toGuideBlocks([
      { kind: "audit", toggles: [{ key: "a", title: "A" }], prompts: [{ title: "P", prompt: "x{s}", ...over }] },
    ]);
  assert.equal(audit({}), null);
  assert.equal(audit({ inserts: [{ slot: "{s}", when: ["nope"], body: "y" }] }), null);
  assert.ok(audit({ inserts: [{ slot: "{s}", when: ["a"], body: "y" }] }));
});

test("media stays on this site", () => {
  assert.equal(toGuideBlocks([{ kind: "figure", src: "https://x.com/a.png", alt: "A" }]), null);
  assert.equal(toGuideBlocks([{ kind: "figure", src: "//x.com/a.png", alt: "A" }]), null);
});

test("labels", () => {
  assert.equal(timecode(90), "01:30");
  assert.equal(linkKind("/tools?category=mcp_servers"), "Directory");
  assert.equal(linkKind("https://www.example.com/a"), "example.com");
});
