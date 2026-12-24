import { test } from "node:test";
import assert from "node:assert/strict";

import { SEO_LIMITS, defaultSeo, describeSeoChange, fillTitle, seoOverrides } from "./seo-settings.ts";
import { readSeoSettings, seoSettingsSchema } from "./validation/settings.ts";

const stock = defaultSeo("Viberation");

test("the defaults are valid, store nothing, and leave the site indexed", () => {
  assert.deepEqual(seoSettingsSchema.parse(stock), stock);
  assert.deepEqual(seoOverrides(stock, "Viberation"), {});
  assert.ok(stock.description.length <= SEO_LIMITS.description);
  for (const empty of [null, undefined, "x", {}]) {
    assert.deepEqual(readSeoSettings(empty, "Viberation"), stock);
  }
});

test("an untouched title follows a new brand name; a chosen one stays", () => {
  assert.equal(readSeoSettings({}, "Acme").titleTemplate, "%s · Acme");
  const own = seoOverrides({ ...stock, titleTemplate: "%s | Hi" }, "Viberation");
  assert.deepEqual(own, { titleTemplate: "%s | Hi" });
  assert.equal(readSeoSettings(own, "Acme").titleTemplate, "%s | Hi");
});

test("one bad stored value does not take the others with it", () => {
  const seo = readSeoSettings({ robots: "none", sitemap: "no", llms: false }, "Viberation");
  assert.deepEqual(seo, { ...stock, llms: false });
});

test("the form refuses what would break a page and tidies the rest", () => {
  const bad = (patch: object) => !seoSettingsSchema.safeParse({ ...stock, ...patch }).success;
  assert.ok(bad({ titleTemplate: "No name" }));
  assert.ok(bad({ titleTemplate: "%s %s" }));
  assert.ok(bad({ description: "  " }));
  assert.ok(bad({ description: "x".repeat(161) }));
  assert.ok(bad({ xHandle: "https://x.com/a" }));
  assert.ok(bad({ robots: "all" }));
  const tidy = seoSettingsSchema.parse({ ...stock, xHandle: "viberation", description: " a\n b " });
  assert.equal(tidy.xHandle, "@viberation");
  assert.equal(tidy.description, "a b");
});

test("a page name is filled in as it is", () => {
  assert.equal(fillTitle("%s · V", "$& tips"), "$& tips · V");
});

test("the history line names each change, and no change is no line", () => {
  assert.equal(describeSeoChange(stock, { ...stock }), "");
  assert.equal(
    describeSeoChange(stock, { ...stock, xHandle: "", llms: false }),
    "X handle: @viberation to none; llms.txt: on to off",
  );
});

test("a handle that was removed stays removed", () => {
  const none = seoOverrides({ ...stock, xHandle: "" }, "Viberation");
  assert.equal(readSeoSettings(none, "Viberation").xHandle, "");
});
