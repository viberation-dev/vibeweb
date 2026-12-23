import { test } from "node:test";
import assert from "node:assert/strict";

import { ADMIN_MODULES, adminModulesFor, filterAdminModules } from "./admin-modules.ts";
import { ADMIN_NAV } from "./nav.ts";

const ids = (modules: readonly { id: string }[]) => modules.map((m) => m.id);

test("module ids and links are unique", () => {
  const hrefs = ADMIN_MODULES.flatMap((m) => m.href ?? []);
  assert.equal(new Set(ids(ADMIN_MODULES)).size, ADMIN_MODULES.length);
  assert.equal(new Set(hrefs).size, hrefs.length);
});

test("a plain admin sees neither site settings nor planned modules", () => {
  const admin = adminModulesFor(false);
  assert.ok(!ids(admin).includes("settings"));
  assert.ok(admin.every((m) => m.href));
  assert.equal(adminModulesFor(true).length, ADMIN_MODULES.length);
});

test("the admin nav is the dashboard plus every built module", () => {
  assert.deepEqual(
    ADMIN_NAV.map((item) => item.href),
    ["/admin", ...ADMIN_MODULES.flatMap((m) => m.href ?? [])],
  );
});

test("category and search narrow together", () => {
  assert.deepEqual(ids(filterAdminModules(ADMIN_MODULES, "all", "  ")), ids(ADMIN_MODULES));
  assert.deepEqual(ids(filterAdminModules(ADMIN_MODULES, "content", "QUOTES")), ["testimonials"]);
  assert.deepEqual(filterAdminModules(ADMIN_MODULES, "system", "quotes"), []);
});
