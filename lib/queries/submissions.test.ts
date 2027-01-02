import assert from "node:assert/strict";
import { test } from "node:test";

import { listSubmissions } from "./submissions.ts";

test("every submission is read, past the API's 1,000 row limit", async () => {
  const rows = Array.from({ length: 2000 }, (_, i) => ({ id: String(i), created_at: new Date(i).toISOString() }));
  const table = (data: object[]) => {
    const query = {
      select: () => query,
      order: () => query,
      range: async (from: number, to: number) => ({ data: data.slice(from, Math.min(to + 1, from + 1000)), error: null }),
    };
    return query;
  };
  const client = { from: (name: string) => table(name === "tool_submissions" ? rows : rows.slice(0, 1)) };

  const all = await listSubmissions(client as never);
  assert.equal(all.length, 2001);
  assert.equal(all[0].id, "1999");
});
