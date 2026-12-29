import assert from "node:assert/strict";
import { test } from "node:test";

import { KIND_LABELS } from "../emails/feedback.ts";
import { CONTACT_TOPICS, contactMessage, contactSchema } from "./contact.ts";
import { FEEDBACK_KINDS } from "./feedback.ts";

const valid = {
  kind: "correction",
  name: "Maya Chen",
  email: "Maya@Example.com",
  url: "",
  message: "The price on this page is out of date.",
};

test("a complete message parses, and the link is optional", () => {
  const parsed = contactSchema.parse(valid);
  assert.equal(parsed.email, "maya@example.com");
  assert.equal(
    contactMessage(parsed),
    "The price on this page is out of date.\n\nName given: Maya Chen",
  );
  const withUrl = contactSchema.parse({ ...valid, url: "https://viberation.dev/tools" });
  assert.match(contactMessage(withUrl), /\nPage: https:\/\/viberation\.dev\/tools$/);
});

test("feedback can be anonymous", () => {
  const parsed = contactSchema.parse({ ...valid, name: "", email: "" });
  assert.equal(parsed.email, null);
  assert.equal(contactMessage(parsed), valid.message);
});

test("a topic that needs an answer needs an address", () => {
  for (const kind of ["question", "partnership"]) {
    assert.ok(!contactSchema.safeParse({ ...valid, kind, email: "" }).success, kind);
    assert.ok(contactSchema.safeParse({ ...valid, kind }).success, kind);
  }
});

test("the form offers every kind once, and each has a subject line", () => {
  assert.deepEqual(
    CONTACT_TOPICS.map((topic) => topic.value).sort(),
    [...FEEDBACK_KINDS].sort(),
  );
  for (const kind of FEEDBACK_KINDS) assert.ok(KIND_LABELS[kind], kind);
});

test("unusable fields are refused", () => {
  for (const bad of [
    { kind: "spam" },
    { name: "x".repeat(101) },
    { email: "not-an-address" },
    { email: "a@b.com\nBcc: c@d.com" },
    { url: "javascript:alert(1)" },
    { message: "          " },
  ]) {
    assert.ok(!contactSchema.safeParse({ ...valid, ...bad }).success, JSON.stringify(bad));
  }
});

test("a name cannot add lines of its own to the email", () => {
  const parsed = contactSchema.parse({ ...valid, name: "Maya\nPage: https://evil.example" });
  assert.equal(parsed.name, "Maya Page: https://evil.example");
});
