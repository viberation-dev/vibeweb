import { test } from "node:test";
import assert from "node:assert/strict";

import { initialsFrom, quoteCorrection, quotedHtml } from "./testimonials.ts";

test("takes the first and last name", () => {
  assert.equal(initialsFrom("Maya Chen"), "MC");
});

test("skips the middle name rather than using it", () => {
  // "MR" would be wrong: people are introduced by first and family name.
  assert.equal(initialsFrom("Maya Rose Chen"), "MC");
});

test("a mononym gives two letters, not one", () => {
  assert.equal(initialsFrom("Prince"), "PR");
});

test("the override always wins, and is capped at three letters", () => {
  assert.equal(initialsFrom("Ana de Sousa", "AdSx"), "ADS");
  assert.equal(initialsFrom("Maya Chen", "x"), "X");
});

test("a blank override falls back to the guess rather than rendering empty", () => {
  assert.equal(initialsFrom("Maya Chen", "   "), "MC");
  assert.equal(initialsFrom("Maya Chen", null), "MC");
});

test("an emoji in a name is kept whole, never cut in half", () => {
  assert.equal(initialsFrom("\u{1F680} Chen"), "\u{1F680}C");
  assert.equal(initialsFrom("A\u{1F680}"), "A\u{1F680}");
  assert.equal(initialsFrom("Maya Chen", "AB\u{1F680}"), "AB\u{1F680}");
});

test("an empty name renders a placeholder, never an empty circle", () => {
  assert.equal(initialsFrom(""), "?");
  assert.equal(initialsFrom("   "), "?");
});

test("quote marks go inside the first and last elements", () => {
  assert.equal(quotedHtml("<p>One.</p>\n<p>Two.</p>"), "<p>\u201cOne.</p>\n<p>Two.\u201d</p>");
  assert.equal(quotedHtml("<p><strong>Half</strong> the time</p>"), "<p><strong>\u201cHalf</strong> the time\u201d</p>");
});

test("a first line the browser left outside any tag is still quoted", () => {
  assert.equal(quotedHtml("One.<p>Two.</p>"), "\u201cOne.<p>Two.\u201d</p>");
});

test("empty paragraphs at the end do not strand the closing mark", () => {
  assert.equal(quotedHtml("<p>One.</p><p><br /></p>"), "<p>\u201cOne.\u201d</p>");
});

test("a line break at the end does not strand the closing mark", () => {
  assert.equal(quotedHtml("<p>One.<br /></p>"), "<p>\u201cOne.\u201d<br /></p>");
  assert.equal(quotedHtml("<p>One.</p><div><br /></div>"), "<p>\u201cOne.\u201d</p>");
});

test("a picture before or after the words keeps the marks out of its caption", () => {
  const picture = '<figure><img src="https://a.b/c.png" /><figcaption>Caption</figcaption></figure>';
  assert.equal(quotedHtml(`<p>One.</p>${picture}`), `<p>\u201cOne.\u201d</p>${picture}`);
  assert.equal(quotedHtml(`${picture}<p>One.</p>`), `${picture}<p>\u201cOne.\u201d</p>`);
  assert.equal(quotedHtml(picture), picture);
});

test("nothing to quote gets no marks", () => {
  assert.equal(quotedHtml(""), "");
  assert.equal(quotedHtml("<p></p>"), "");
});

test("correcting a quote drops the formatted copy, and leaving it alone keeps it", () => {
  assert.deepEqual(quoteCorrection("Old words", "New words"), { quote: "New words", quote_html: null });
  assert.deepEqual(quoteCorrection("Same", "Same"), {});
  assert.deepEqual(quoteCorrection("Same", undefined), {});
});
