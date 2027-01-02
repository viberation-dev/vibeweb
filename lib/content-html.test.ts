import assert from "node:assert/strict";
import { test } from "node:test";

import {
  bodyColumns,
  cleanHtml,
  embedUrl,
  htmlToText,
  needsHtml,
  splitHtmlIntro,
  splitHtmlAfterParagraph,
  textToHtml,
} from "./content-html.ts";

test("nothing that can run code survives", () => {
  const dirty = [
    "<script>alert(1)</script>",
    '<p onclick="x()">hi</p>',
    '<a href="javascript:alert(1)">x</a>',
    '<img src="x" onerror="alert(1)">',
    '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
    '<svg><script>1</script></svg><style>p{}</style><form action="/x"><input></form>',
    '<iframe srcdoc="<script>1</script>"></iframe>',
  ].join("");
  assert.doesNotMatch(cleanHtml(dirty), /script|onclick|onerror|javascript:|data:|srcdoc|style|form|svg/i);
});

test("only listed sites can be embedded", () => {
  assert.equal(cleanHtml('<iframe src="https://evil.example/embed"></iframe>'), "");
  assert.equal(cleanHtml('<iframe src="//www.youtube.com.evil.example/x"></iframe>'), "");
  assert.match(cleanHtml('<iframe src="https://player.vimeo.com/video/1"></iframe>'), /player\.vimeo\.com/);
});

test("the editor's own markup is kept, and browser variants are normalised", () => {
  const callout = '<aside class="callout"><p><strong>Tip:</strong> x</p></aside>';
  assert.equal(cleanHtml(callout), callout);
  assert.equal(cleanHtml("<b>a</b><i>b</i><strike>c</strike>"), "<strong>a</strong><em>b</em><s>c</s>");
  assert.match(cleanHtml('<img src="/images/a.webp" alt="A">'), /src="\/images\/a\.webp"/);
});

test("text keeps paragraphs, list lines and typed entities", () => {
  assert.equal(htmlToText("<h2>One</h2><p>Two &amp; <b>three</b></p>"), "One\n\nTwo & three");
  assert.equal(htmlToText("<ul><li>a</li><li>b</li></ul><p>c</p>"), "a\nb\n\nc");
  assert.equal(htmlToText("<p>&amp;lt; is &lt;</p>"), "&lt; is <");
  assert.equal(htmlToText("First line<p>Second line</p>"), "First line\n\nSecond line");
  assert.equal(htmlToText("<ul><li>Node<ul><li>v20</li></ul></li></ul>"), "Node\nv20");
});

test("plain text survives a trip through the editor", () => {
  const text = "First <b>literal</b> & line\nsecond line\n\nNext paragraph";
  assert.equal(htmlToText(textToHtml(text, false)), text);
  const sheet = "git status   what changed\n\ngit diff     how";
  assert.equal(htmlToText(textToHtml(sheet, true)), sheet);
  assert.match(textToHtml("run `npm test`", false), /<code>npm test<\/code>/);
});

test("the plain text opens with the first paragraph, not a heading", () => {
  assert.equal(bodyColumns("<h2>Overview</h2>\n<p>What it is.</p><h3>Next</h3>").body, "What it is.\n\nNext\n\nOverview");
});

test("an emptied editor saves no body, a lone picture does", () => {
  assert.deepEqual(bodyColumns("<p><br></p>"), { body: "", body_html: null });
  assert.ok(bodyColumns('<img src="/a.webp" alt="">').body_html);
});

test("the ad split counts top-level paragraphs only and never cuts an element", () => {
  const html = "<p>1</p><aside><p>x</p><p>y</p></aside><p>2<br />b</p><p>3</p>";
  assert.deepEqual(splitHtmlAfterParagraph(html, 2), [
    "<p>1</p><aside><p>x</p><p>y</p></aside><p>2<br />b</p>",
    "<p>3</p>",
  ]);
  assert.deepEqual(splitHtmlAfterParagraph(html, 3), [html, ""]);
});

test("video links become embeds and unknown sites are refused", () => {
  const embed = "https://www.youtube-nocookie.com/embed/abc";
  assert.equal(embedUrl("https://www.youtube.com/watch?v=abc&t=3"), embed);
  assert.equal(embedUrl("https://youtu.be/abc"), embed);
  assert.equal(embedUrl("https://example.com/embed"), null);
  assert.equal(embedUrl("not a url"), null);
});

test("a tool's first paragraph becomes its intro and the rest keeps its formatting", () => {
  assert.deepEqual(splitHtmlIntro("<p>One &amp; <strong>two</strong>.</p><ul><li>a</li></ul>"), {
    intro: "One & two.",
    html: "<ul><li>a</li></ul>",
  });
  // A heading above it stays with the rest.
  assert.deepEqual(splitHtmlIntro("<h2>What</h2><p>One.</p><p>Two.</p>"), { intro: "One.", html: "<h2>What</h2><p>Two.</p>" });
  assert.deepEqual(splitHtmlIntro("<ul><li>a</li></ul>"), { intro: null, html: "<ul><li>a</li></ul>" });
  const picture = '<p><img src="https://x.dev/a.png" alt="A" loading="lazy" /></p>';
  assert.deepEqual(splitHtmlIntro(picture), { intro: null, html: picture });
});

test("plain paragraphs need no formatted copy", () => {
  assert.equal(needsHtml("<p>One.<br />Two.</p>\n<p>Three.</p>"), false);
  assert.equal(needsHtml("<p>One <em>two</em>.</p>"), true);
  assert.equal(needsHtml("<pre><code>x</code></pre>"), true);
});
