import assert from "node:assert/strict";
import { test } from "node:test";

import { isAdFreePath } from "./ad-free-paths.ts";

test("token-bearing and private routes are ad-free", () => {
  for (const p of ["/email/unsubscribe", "/reset-password", "/auth/confirm", "/account/settings", "/login", "/onboarding"]) {
    assert.equal(isAdFreePath(p), true, p);
  }
});

test("public routes can show ads, and prefixes match whole segments", () => {
  for (const p of ["/", "/tools", "/blog/post", "/emails-guide", "/accounting"]) {
    assert.equal(isAdFreePath(p), false, p);
  }
});
