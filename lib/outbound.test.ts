import assert from "node:assert/strict";
import { test } from "node:test";

import { isCountableClick, outboundRel, safeOutboundUrl } from "./outbound.ts";

test("passes ordinary http(s) destinations through", () => {
  assert.equal(safeOutboundUrl("https://cursor.com"), "https://cursor.com/");
  assert.equal(safeOutboundUrl("http://example.com/path?ref=viberation"), "http://example.com/path?ref=viberation");
});

test("rejects the empty default migration 06 gives every tool", () => {
  // outbound_url is `not null default ''`, so most rows are '' until someone
  // fills them in. That must 404, not redirect to the site root.
  assert.equal(safeOutboundUrl(""), null);
  assert.equal(safeOutboundUrl(null), null);
  assert.equal(safeOutboundUrl(undefined), null);
});

test("rejects schemes that execute in the visitor's context", () => {
  assert.equal(safeOutboundUrl("javascript:alert(1)"), null);
  assert.equal(safeOutboundUrl("data:text/html,<script>alert(1)</script>"), null);
});

test("rejects relative values rather than resolving them against the site", () => {
  assert.equal(safeOutboundUrl("/tools"), null);
  assert.equal(safeOutboundUrl("cursor.com"), null);
});

test("sponsored is claimed only for links that actually are", () => {
  assert.equal(outboundRel(true), "noopener noreferrer sponsored");
  assert.equal(outboundRel(false), "noopener noreferrer");
});

test("every outbound link keeps its security rel regardless", () => {
  for (const rel of [outboundRel(true), outboundRel(false)]) {
    assert.ok(rel.includes("noopener"));
    assert.ok(rel.includes("noreferrer"));
  }
});

test("counts real browsers, skips bots and prefetches", () => {
  const chrome =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
  const h = (init: Record<string, string>) => new Headers(init);

  assert.equal(isCountableClick(h({ "user-agent": chrome })), true);
  assert.equal(isCountableClick(h({})), false);
  assert.equal(isCountableClick(h({ "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" })), false);
  assert.equal(isCountableClick(h({ "user-agent": "python-requests/2.32" })), false);
  assert.equal(isCountableClick(h({ "user-agent": "Slackbot-LinkExpanding 1.0" })), false);
  assert.equal(isCountableClick(h({ "user-agent": chrome, "sec-purpose": "prefetch" })), false);
});
