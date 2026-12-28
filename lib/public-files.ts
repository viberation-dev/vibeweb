import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export type PublicFile = { path: string; bytes: number };

/**
 * The media that ships in public/, listed when next.config.ts loads. Has to
 * happen at build: on Netlify those files go to the CDN and are not on disk
 * where the page renders.
 */
export function listPublicFiles(root = join(process.cwd(), "public")): PublicFile[] {
  // Missing wherever the built site loads its config without public/ beside it.
  return ["images", "logos", "brand"].filter((folder) => existsSync(join(root, folder))).flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return {
          path: file.slice(root.length).replaceAll("\\", "/"),
          bytes: statSync(file).size,
        };
      }),
  );
}
