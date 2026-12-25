/*
 * Backports one React fix into the react-dom that Next 15 bundles. Runs as
 * `postinstall`.
 *
 * While hydrating, React keeps a cursor on the next server-rendered node. If
 * an element's content has not finished streaming in, React pauses inside
 * that element and then runs it again, but without moving the cursor back. It
 * compares the element with its own first child, reports a hydration mismatch
 * (error 418 in production) and rebuilds the page. It depends on network
 * timing, so any page can hit it now and then; large ones hit it most.
 *
 * Next 16's React has the fix (seen in 16.5.3); no 15.x up to 15.5.31 does.
 * Delete this script and the `postinstall` line when moving to Next 16.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(join(process.cwd(), "package.json"));
const cjs = join(
  dirname(require.resolve("next/package.json")),
  "dist/compiled/react-dom/cjs",
);

const MARK = "/* patched: hydration replay */";
// The unfixed code: the host-element case falls straight through to default.
const UNFIXED = /(case 5:\s+resetHooksOnUnwind\((\w+)\);)(\s+default:)/g;

for (const build of ["development", "production"]) {
  const file = join(cjs, `react-dom-client.${build}.js`);
  const source = readFileSync(file, "utf8");
  if (source.includes(MARK)) continue;

  if ([...source.matchAll(UNFIXED)].length !== 1) {
    throw new Error(
      `${file} no longer has the code this script patches. If Next now ships ` +
        "the fix, delete scripts/patch-react-hydration.mjs and its postinstall line.",
    );
  }

  writeFileSync(
    file,
    source.replace(
      UNFIXED,
      (_, unfixed, fiber, next) => `${unfixed} ${MARK}
      if (${fiber} === hydrationParentFiber) {
        var wasHydrating = isHydrating;
        popToNextHostParent(${fiber});
        if (!wasHydrating) isHydrating = true;
        else if (${fiber}.stateNode != null) nextHydratableInstance = ${fiber}.stateNode;
      }${next}`,
    ),
  );
  console.log(`Patched react-dom-client.${build}.js (hydration replay)`);
}
