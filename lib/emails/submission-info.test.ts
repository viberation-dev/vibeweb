import assert from "node:assert/strict";
import { test } from "node:test";

import { renderSubmissionInfoEmail } from "./submission-info.ts";

test("a stranger's name cannot add markup or a second subject line", () => {
  const mail = renderSubmissionInfoEmail({ name: "<b>X</b>\r\nBcc: a@b.c", note: "Is <it> free?" });
  assert.ok(!/[\r\n]/.test(mail.subject));
  assert.ok(!mail.html.includes("<b>X") && !mail.html.includes("<it>"));
  assert.ok(mail.text.includes("Is <it> free?"));
});
