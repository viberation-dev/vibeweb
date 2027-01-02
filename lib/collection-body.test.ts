import assert from "node:assert/strict";
import { test } from "node:test";

import { collectionColumns, collectionEditorHtml, collectionGuideHtml } from "./collection-body.ts";

test("the opening paragraph becomes the description, as plain text", () => {
  const saved = collectionColumns("<p>For <strong>solo</strong><br>builders.</p><h2>How</h2><p>More.</p>");
  assert.equal(saved.description, "For solo builders.");
  assert.match(saved.text, /More\./);
});

test("a heading on top does not become the description", () => {
  assert.equal(collectionColumns("<h2>Overview</h2><p>For teams.</p>").description, "For teams.");
});

test("an empty body saves as nothing", () => {
  assert.deepEqual(collectionColumns("<p><br></p>"), { description: "", body_html: null, text: "" });
});

test("the page shows the guide without repeating its opening paragraph", () => {
  assert.equal(collectionGuideHtml("<p>For teams.</p><h2>How</h2><p>More.</p>"), "<h2>How</h2><p>More.</p>");
  assert.equal(collectionGuideHtml("<p>Only this.</p>"), "");
  assert.equal(collectionGuideHtml("<h2>How</h2><p>More.</p>"), "<h2>How</h2><p>More.</p>");
  assert.equal(collectionGuideHtml(null), "");
});

test("a collection with only a description opens as a paragraph", () => {
  assert.equal(collectionEditorHtml({ description: "A & B", body_html: null }), "<p>A &amp; B</p>");
});
