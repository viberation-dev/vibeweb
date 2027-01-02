import { test } from "node:test";
import assert from "node:assert/strict";

import { testimonialEditorSchema } from "./testimonial.ts";

const row = {
  quote: "It works.",
  quote_html: "<p>It works.</p>",
  author_name: "Maya Chen",
  location: "",
  initials: "",
  speaking_as: "",
  source_url: "",
  consent_at: "2026-12-01",
  published: "on",
  sort_order: "0",
};

test("empty optional fields become null", () => {
  const parsed = testimonialEditorSchema.parse(row);
  assert.deepEqual([parsed.location, parsed.initials, parsed.speaking_as, parsed.source_url], [null, null, null, null]);
});

test("sample text can be saved as a draft but not published", () => {
  const sample = { ...row, quote: "[[Their exact words]], in bold" };
  assert.equal(testimonialEditorSchema.safeParse(sample).success, false);
  assert.equal(testimonialEditorSchema.safeParse({ ...sample, published: "" }).success, true);
});

test("consent and a known role are enforced", () => {
  assert.equal(testimonialEditorSchema.safeParse({ ...row, consent_at: "" }).success, false);
  assert.equal(testimonialEditorSchema.safeParse({ ...row, speaking_as: "CEO of everything" }).success, false);
  assert.equal(testimonialEditorSchema.parse({ ...row, speaking_as: "Indie hacker" }).speaking_as, "Indie hacker");
});
