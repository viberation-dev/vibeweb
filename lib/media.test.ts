import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";

import {
  CODE_USES,
  coverCrop,
  findUses,
  formatBytes,
  isMediaUrl,
  mediaSlug,
  mediaUrl,
  savedPercent,
} from "./media.ts";
import { listPublicFiles } from "./public-files.ts";
import { figureBlock } from "./validation/blocks.ts";
import { newMedia } from "./validation/media.ts";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://ref.supabase.co";
const ID = "0b9d7a52-6a5e-4c43-9a0e-3f0f6f6d9c11";

test("file names become safe Storage keys", () => {
  assert.equal(mediaSlug("Hero Shot (1).PNG"), "hero-shot-1");
  assert.equal(mediaSlug("Été.jpg"), "ete");
  assert.equal(mediaSlug("日本.png"), "file");
});

test("sizes read like a file manager's", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(4300), "4.2 KB");
  assert.equal(formatBytes(142 * 1024), "142 KB");
  assert.equal(formatBytes(1024 ** 3), "1 GB");
});

test("savings compare against the picked files, and nothing uploaded is not 0%", () => {
  assert.equal(savedPercent([]), null);
  assert.equal(savedPercent([{ bytes: 40, originalBytes: 100 }]), 60);
});

test("the social crop keeps the focal point", () => {
  const og = { width: 1200, height: 630 };
  // A tall picture loses top and bottom; "Top" keeps more of the top.
  const tall = { width: 1200, height: 1600 };
  assert.deepEqual(coverCrop(tall, og, "50% 50%"), { x: 0, y: 485, width: 1200, height: 630 });
  assert.equal(coverCrop(tall, og, "50% 15%").y, 145.5);
  // A wide one loses the sides.
  assert.equal(coverCrop({ width: 2400, height: 630 }, og, "80% 50%").x, 960);
});

test("a use is the whole path, not a longer name that starts with it", () => {
  const sources = [
    { label: "Guide", href: "/g", text: '{"src":"/images/a.webp"}' },
    { label: "Other", text: "/images/a.webp2" },
    { label: "Upload", text: `https://ref.supabase.co/x/media/${ID}/small.webp` },
  ];
  assert.deepEqual(findUses("/images/a.webp", sources), [{ label: "Guide", href: "/g" }]);
  assert.deepEqual(findUses(`/${ID}/`, sources), [{ label: "Upload", href: undefined }]);
});

test("figures take uploads from our bucket and no other remote picture", () => {
  const figure = (src: string) => figureBlock.safeParse({ kind: "figure", src, alt: "A" }).success;
  assert.ok(figure(mediaUrl(`${ID}/a.webp`)));
  assert.ok(figure("/images/a.webp"));
  assert.equal(figure(`https://evil.supabase.co/storage/v1/object/public/media/${ID}/a.webp`), false);
  assert.equal(isMediaUrl(mediaUrl(`${ID}/../avatars/a.webp`)), false);
});

test("an upload cannot be filed under another upload's folder", () => {
  const media = {
    id: ID, filename: "a.png", path: `${ID}/a.webp`, mime_type: "image/webp",
    width: 1, height: 1, bytes: 1, original_bytes: 1, collection: "hero", variants: [],
  };
  assert.ok(newMedia.safeParse(media).success);
  const other = `${ID.replace("0b", "1b")}/a.webp`;
  assert.equal(newMedia.safeParse({ ...media, path: other }).success, false);
  assert.equal(newMedia.safeParse({ ...media, mime_type: "text/html" }).success, false);
});

test("public files are listed with site paths, and the code's own uses exist", () => {
  const paths = listPublicFiles().map((file) => file.path);
  assert.ok(paths.includes("/images/learn/mcp-trust-sandbox.webp"));
  for (const path of Object.keys(CODE_USES)) assert.ok(existsSync(`public${path}`), path);
});
