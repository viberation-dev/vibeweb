import assert from "node:assert/strict";
import { test } from "node:test";

import { fromToolsListingKey, toolsListingKey } from "./tools-url.ts";

const roundTrip = (qs: string) =>
  fromToolsListingKey(toolsListingKey(new URLSearchParams(qs))!);

test("a listing key carries the filters through, odd tag values included", () => {
  assert.deepEqual(roundTrip("category=models&tag=a/b+c%25&page=2"), {
    category: "models",
    tag: "a/b c%",
    page: "2",
  });
});

test("the unfiltered directory and unknown params share one key", () => {
  assert.equal(
    toolsListingKey(new URLSearchParams("")),
    toolsListingKey(new URLSearchParams("utm_source=x&_rsc=1")),
  );
  assert.deepEqual(roundTrip(""), {});
});

test("one filter set makes one key whatever the order", () => {
  assert.equal(
    toolsListingKey(new URLSearchParams("sort=new&category=ides")),
    toolsListingKey(new URLSearchParams("category=ides&sort=new")),
  );
});

test("a search is not cached", () => {
  assert.equal(toolsListingKey(new URLSearchParams("q=agent")), null);
  assert.notEqual(toolsListingKey(new URLSearchParams("q=")), null);
});

test("a junk key falls back to the whole directory", () => {
  assert.deepEqual(fromToolsListingKey("!!!"), {});
});
