import assert from "node:assert/strict";
import { test } from "node:test";

import { isStaff, landingPath, staffLabel } from "./app-role.ts";

test("staff roles pass the gate", () => {
  assert.equal(isStaff("admin"), true);
  assert.equal(isStaff("super_admin"), true);
});

test("members and the signed-out do not", () => {
  assert.equal(isStaff("member"), false);
  assert.equal(isStaff(null), false);
  assert.equal(isStaff(undefined), false);
});

test("super admins land on /admin only when no target was asked for", () => {
  assert.equal(landingPath("super_admin", "/"), "/admin");
  assert.equal(landingPath("admin", "/"), "/");
  assert.equal(landingPath("super_admin", "/tools"), "/tools");
  assert.equal(landingPath("member", "/"), "/");
  assert.equal(landingPath(null, "/"), "/");
});

test("staff labels name the role, members get none", () => {
  assert.equal(staffLabel("super_admin"), "Super Admin");
  assert.equal(staffLabel("admin"), "Admin");
  assert.equal(staffLabel("member"), null);
});
