/**
 * Runtime design tokens (VIB-246, VIB-247).
 *
 * STOCK restates a few values from globals.css, so the first tests read the
 * stylesheet and fail when the two disagree.
 */
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  DESIGN_CHOICES,
  DESIGN_CHOICE_NAMES,
  DESIGN_MEDIA,
  DESIGN_MODES,
  DESIGN_TOKENS,
  DESIGN_TOKEN_NAMES,
  STOCK,
  describeDesignChange,
  designContrastProblem,
  designPreviewVars,
  designTokensCss,
  parseDesignTokens,
  resolveBrand,
  resolveDesignColours,
  resolveDesignMedia,
  withAlpha,
  withDesignChoice,
  withDesignMedia,
  withDesignText,
  withDesignToken,
} from "./design-tokens.ts";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

/** The stock hex of one custom property in one mode's block. */
function shipped(mode: (typeof DESIGN_MODES)[number], name: string) {
  const selector = { light: ":root", dark: ".dark" }[mode];
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("\n}", start));
  return block
    .match(new RegExp(`\\s${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]
    .toLowerCase();
}

test("STOCK matches what globals.css ships", () => {
  for (const mode of DESIGN_MODES) {
    for (const [name, colour] of Object.entries(STOCK[mode])) {
      assert.equal(shipped(mode, name), colour, `${mode} ${name}`);
    }
  }
});

test("linked tokens really do share the stock colour in globals.css", () => {
  for (const mode of DESIGN_MODES) {
    for (const name of DESIGN_TOKEN_NAMES) {
      for (const linked of DESIGN_TOKENS[name].linked) {
        assert.equal(shipped(mode, linked), STOCK[mode][name], `${mode} ${linked}`);
      }
    }
  }
});

test("the first option of every choice is what globals.css ships", () => {
  const start = css.indexOf(":root {");
  const root = css.slice(start, css.indexOf("\n}", start));
  for (const name of DESIGN_CHOICE_NAMES) {
    for (const [property, value] of Object.entries(DESIGN_CHOICES[name].options[0].css)) {
      assert.ok(root.includes(`  ${property}: ${value};`), `${property}: ${value}`);
    }
  }
});

test("every font on offer is loaded by the root layout", () => {
  const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  for (const name of ["heading-font", "body-font", "mono-font"] as const) {
    for (const { id } of DESIGN_CHOICES[name].options) {
      assert.ok(layout.includes(`variable: "--font-${id}"`), id);
    }
  }
});

test("a choice is stored by id, and only a listed one that is not stock", () => {
  assert.deepEqual(
    parseDesignTokens({ choices: { "surface-radius": "sharp", "control-radius": "mixed" } }),
    { choices: { "surface-radius": "sharp" } },
  );
  assert.deepEqual(
    parseDesignTokens({ choices: { "surface-radius": "9px;} body{display:none", nope: "x" } }),
    {},
  );
  assert.deepEqual(withDesignChoice({}, "control-radius", "pill"), {
    choices: { "control-radius": "pill" },
  });
});

test("a choice is painted once for both modes, and named in the history", () => {
  const picked = withDesignChoice({}, "control-radius", "rounded");
  assert.equal(
    designTokensCss(picked),
    "html:root{--control-radius:0.375rem;--chip-radius:0.375rem}",
  );
  assert.equal(designContrastProblem(picked), null);
  assert.equal(
    describeDesignChange({ tokens: {}, defaults: {} }, { tokens: picked, defaults: {} }),
    "Button & chip radius: Mixed to Rounded",
  );
  // The preview spells stock out, so it does not inherit what is saved.
  assert.equal(designPreviewVars({}, "light")["--chip-radius"], "9999px");
});

test("parseDesignTokens keeps only registered tokens with hex colours", () => {
  assert.deepEqual(
    parseDesignTokens({
      light: { "--background": "#FFEEDD", "--destructive": "#000000" },
      dark: { "--background": "red;} body{display:none" },
      sepia: { "--background": "#112233" },
    }),
    { light: { "--background": "#ffeedd" } },
  );
  assert.deepEqual(parseDesignTokens(null), {});
  assert.deepEqual(parseDesignTokens("nope"), {});
});

test("a token set back to its stock colour is not an override", () => {
  assert.deepEqual(
    parseDesignTokens({ light: { "--background": STOCK.light["--background"] } }),
    {},
  );
});

test("opacity: 8-digit hex is kept, fully opaque collapses to 6", () => {
  assert.equal(withAlpha("#112233", 0.5), "#11223380");
  assert.equal(withAlpha("#11223380", 1), "#112233");
  assert.deepEqual(
    parseDesignTokens({ light: { "--card": "#FFFFFFFF", "--primary": "#0000CC80" } }),
    { light: { "--primary": "#0000cc80" } },
  );
});

test("designTokensCss emits one rule per overridden mode, nothing otherwise", () => {
  assert.equal(designTokensCss({}), "");
  assert.equal(
    designTokensCss({
      light: { "--background": "#ffeedd" },
      dark: { "--background": "#000000" },
    }),
    "html:root:not(.dark){--background:#ffeedd}html.dark{--background:#000000}",
  );
});

test("an override carries its linked and derived tokens", () => {
  assert.equal(
    designTokensCss({ light: { "--card": "#fafafa", "--primary": "#0000cc" } }),
    "html:root:not(.dark){--card:#fafafa;--popover:#fafafa;--sidebar:#fafafa;" +
      "--primary:#0000cc;--ring:#0000cc;--sidebar-primary:#0000cc;" +
      "--primary-hover:color-mix(in oklab,var(--primary) 85%,#000)}",
  );
});

test("designContrastProblem passes stock and refuses an unreadable ground", () => {
  assert.equal(designContrastProblem({}), null);
  assert.equal(designContrastProblem({ light: { "--background": "#ffffff" } }), null);
  assert.match(
    designContrastProblem({ light: { "--background": "#777777" } }) ?? "",
    /Light mode: .* on Page background/,
  );
  assert.match(
    designContrastProblem({ dark: { "--background": "#ffffff" } }) ?? "",
    /Dark mode: .* on Page background/,
  );
});

test("the contrast guard covers card and the label on primary", () => {
  assert.match(
    designContrastProblem({ light: { "--card": "#222222" } }) ?? "",
    /Card text .* on Card/,
  );
  assert.match(
    designContrastProblem({ light: { "--primary": "#ffff00" } }) ?? "",
    /Light mode: Primary/,
  );
});

test("the contrast guard flattens opacity before measuring", () => {
  // Opaque, this blue is fine; at 30% over paper it is too pale to read.
  assert.equal(designContrastProblem({ light: { "--primary": "#0000cc" } }), null);
  assert.match(
    designContrastProblem({ light: { "--primary": "#0000cc4d" } }) ?? "",
    /Light mode: Primary/,
  );
});

test("withDesignToken moves one token and leaves the rest alone", () => {
  const start = { light: { "--card": "#fafafa" }, dark: { "--card": "#000000" } };
  assert.deepEqual(withDesignToken(start, "light", "--border", "#CCCCCC"), {
    light: { "--card": "#fafafa", "--border": "#cccccc" },
    dark: { "--card": "#000000" },
  });
  // Back to stock is not an override any more.
  assert.deepEqual(withDesignToken(start, "dark", "--card", STOCK.dark["--card"]), {
    light: { "--card": "#fafafa" },
  });
});

test("resolveDesignColours is stock plus overrides plus their linked tokens", () => {
  assert.deepEqual(resolveDesignColours({}, "dark"), STOCK.dark);
  const light = resolveDesignColours({ light: { "--foreground": "#222222" } }, "light");
  assert.equal(light["--foreground"], "#222222");
  assert.equal(light["--card-foreground"], "#222222");
  assert.equal(light["--background"], STOCK.light["--background"]);
});

test("describeDesignChange names what moved, and is empty when nothing did", () => {
  const empty = { tokens: {}, defaults: {} };
  assert.equal(describeDesignChange(empty, empty), "");
  assert.equal(
    describeDesignChange(empty, {
      tokens: { light: { "--background": "#ffeedd" } },
      defaults: { dark: { "--card": "#000000" } },
    }),
    "Light Page background: #fffff2 to #ffeedd; Dark Card surface default: #101018 to #000000",
  );
});

test("changing Text is checked on the card too, through its linked token", () => {
  // Reads on paper (4.6:1), but not on a card moved to mid grey.
  assert.equal(designContrastProblem({ light: { "--foreground": "#6b6b6b" } }), null);
  assert.match(
    designContrastProblem({
      light: { "--foreground": "#6b6b6b", "--card": "#d0d0d0" },
    }) ?? "",
    /Card text \(#6b6b6b\) on Card/,
  );
  assert.match(
    designContrastProblem({ dark: { "--muted-foreground": "#444444" } }) ?? "",
    /Dark mode: Muted metadata text/,
  );
});

test("a border override is carried to inputs and never contrast-checked", () => {
  assert.equal(
    designTokensCss({ dark: { "--border": "#ffffff" } }),
    "html.dark{--border:#ffffff;--input:#ffffff;--sidebar-border:#ffffff}",
  );
  assert.equal(designContrastProblem({ dark: { "--border": "#07070c" } }), null);
});

test("strong text carries its linked tokens and is checked on every surface", () => {
  assert.equal(
    designTokensCss({ light: { "--secondary-foreground": "#222222" } }),
    "html:root:not(.dark){--secondary-foreground:#222222;--accent-foreground:#222222;" +
      "--sidebar-accent-foreground:#222222}",
  );
  assert.match(
    designContrastProblem({ light: { "--secondary-foreground": "#bbbbbb" } }) ?? "",
    /Light mode: Strong heading text/,
  );
});

test("brand text is cleaned, bounded, and never reaches the stylesheet", () => {
  const hostile = "</style><script>";
  const tokens = parseDesignTokens({ text: { "brand-name": `  ${hostile}  `, tagline: "a\n b" } });
  assert.deepEqual(tokens, { text: { "brand-name": hostile, tagline: "a b" } });
  assert.equal(designTokensCss(tokens), "");
  // Too long, empty, stock and unknown are all "no override".
  assert.deepEqual(
    parseDesignTokens({ text: { "brand-name": "x".repeat(25), tagline: " ", nope: "x" } }),
    {},
  );
  assert.deepEqual(parseDesignTokens({ text: { "brand-name": "Viberation" } }), {});
});

test("a half-typed name survives other edits, and trailing space is no change", () => {
  const typing = withDesignText({}, "brand-name", "");
  assert.equal(resolveBrand(withDesignChoice(typing, "brand-mark", "bolt")).name, "");
  const at = (name: string) => ({ tokens: withDesignText({}, "brand-name", name), defaults: {} });
  assert.equal(describeDesignChange(at("Acme"), at("Acme ")), "");
  assert.equal(describeDesignChange(at("Viberation"), at("Acme")), "Brand name: Viberation to Acme");
});

test("a mark alone writes no CSS", () => {
  assert.equal(designTokensCss(withDesignChoice({}, "brand-mark", "hub")), "");
});

test("a picture is kept only as a path in the media bucket", () => {
  const path = "0b9d7a52-6a5e-4c43-9a0e-3f0f6f6d9c11/hero.webp";
  assert.deepEqual(parseDesignTokens({ media: { "tool-hero": path, nope: path } }), {
    media: { "tool-hero": path },
  });
  for (const bad of ["https://evil.example/x.png", `${path}?x`, "../secret", "javascript:alert(1)"]) {
    assert.deepEqual(parseDesignTokens({ media: { "tool-hero": bad } }), {});
  }
  const picked = withDesignMedia({}, "tool-hero", path);
  assert.ok(resolveDesignMedia(picked, "tool-hero").endsWith(`/media/${path}`));
  assert.equal(resolveDesignMedia(picked, "share-image"), "/opengraph-image.png");
  assert.equal(
    describeDesignChange({ tokens: {}, defaults: {} }, { tokens: picked, defaults: {} }),
    "Tool page picture: original to hero.webp",
  );
});

test("the shipped pictures exist in public/", () => {
  for (const { stock } of Object.values(DESIGN_MEDIA)) {
    assert.ok(existsSync(new URL(`../public${stock}`, import.meta.url)), stock);
  }
});
