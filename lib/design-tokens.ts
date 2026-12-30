/**
 * Design tokens staff can change from /admin/settings (VIB-246, VIB-247).
 *
 * `app/globals.css` stays the design system. This is the short list of its
 * custom properties that may be overridden at runtime, stored as
 * `site_settings.design_tokens` and emitted by the root layout as a style
 * block on top of the stylesheet.
 *
 * To make another token editable, add it to DESIGN_TOKENS, give STOCK its
 * shipped values, and add a CONTRAST_CHECKS line for any text that sits on
 * it. The form, the validation, the history and the override all read this
 * file, so nothing else changes and no migration is needed.
 *
 * Settings that are a pick from a list rather than a colour (density, radius, fonts)
 * live in DESIGN_CHOICES and work the same way: add an entry there and it is
 * stored, validated, painted and recorded.
 *
 * Alias-free and dependency-free so it runs under plain `node --test`, for
 * the same reason lib/theme.ts is.
 */
import { contrastRatio, hexToRgb, rgbToHex } from "./color-contrast.ts";
import { MEDIA_PATH, mediaUrl } from "./media.ts";

export const DESIGN_MODES = ["light", "dark"] as const;
export type DesignMode = (typeof DESIGN_MODES)[number];

export const DESIGN_MODE_LABELS: Record<DesignMode, string> = {
  light: "Light",
  dark: "Dark",
};

type TokenSpec = {
  label: string;
  /** Tokens globals.css sets to the same colour, which follow an override. */
  linked: readonly string[];
  /** Tokens computed from this one, as the CSS to emit per mode. */
  derived?: Record<string, Record<DesignMode, string>>;
};

export const DESIGN_TOKENS = {
  "--background": { label: "Page background", linked: [] },
  "--card": { label: "Card surface", linked: ["--popover", "--sidebar"] },
  "--border": { label: "Border outline", linked: ["--input", "--sidebar-border"] },
  "--foreground": {
    label: "Body text",
    linked: ["--card-foreground", "--popover-foreground", "--sidebar-foreground"],
  },
  "--secondary-foreground": {
    label: "Strong heading text",
    linked: ["--accent-foreground", "--sidebar-accent-foreground"],
  },
  "--muted-foreground": { label: "Muted metadata text", linked: [] },
  "--primary": {
    label: "Primary accent",
    linked: ["--ring", "--sidebar-primary"],
    // Hover is a colour swap, never opacity: darker in light, lighter in dark.
    derived: {
      "--primary-hover": {
        light: "color-mix(in oklab,var(--primary) 85%,#000)",
        dark: "color-mix(in oklab,var(--primary) 88%,#fff)",
      },
    },
  },
} as const satisfies Record<string, TokenSpec>;

export type DesignTokenName = keyof typeof DESIGN_TOKENS;

export const DESIGN_TOKEN_NAMES = Object.keys(DESIGN_TOKENS) as [
  DesignTokenName,
  ...DesignTokenName[],
];

/**
 * What globals.css ships, for the editable tokens and the ones they are
 * checked against. lib/design-tokens.test.ts reads the stylesheet and fails
 * if these drift from it.
 */
export const STOCK: Record<DesignMode, Record<string, string>> = {
  light: {
    "--background": "#fffff2",
    "--foreground": "#1a1a18",
    "--card": "#ffffff",
    "--card-foreground": "#1a1a18",
    "--border": "#e3e3d2",
    "--muted-foreground": "#5a5a54",
    "--primary": "#011aff",
    "--primary-foreground": "#ffffff",
    "--secondary": "#f2f2e4",
    "--secondary-foreground": "#050505",
  },
  dark: {
    "--background": "#07070c",
    "--foreground": "#f2f2f5",
    "--card": "#101018",
    "--card-foreground": "#f2f2f5",
    "--border": "#23232e",
    "--muted-foreground": "#9c9caa",
    "--primary": "#6072ff",
    "--primary-foreground": "#07070c",
    "--secondary": "#16161f",
    "--secondary-foreground": "#ffffff",
  },
};

/** The design system's own colours, offered as swatches in the picker. */
export const DESIGN_PRESETS = [
  { label: "Paper", colour: "#fffff2" },
  { label: "White", colour: "#ffffff" },
  { label: "Sand", colour: "#f2f2e4" },
  { label: "Ink", colour: "#050505" },
  { label: "Night", colour: "#07070c" },
  { label: "Slate", colour: "#101018" },
  { label: "Blue", colour: "#011aff" },
  { label: "Bright blue", colour: "#6072ff" },
  { label: "Lime", colour: "#e4ff1a" },
] as const;

type ChoiceSpec = {
  label: string;
  /**
   * The first is what globals.css ships. Only the id is stored; the CSS is
   * written here, so nothing from the database reaches the style block.
   */
  options: readonly {
    id: string;
    label: string;
    hint: string;
    css: Record<string, string>;
  }[];
};

/** `--radius` for a card of this many pixels: a card is 1.8x the base. */
const cardRadius = (px: number) => ({ "--radius": `${+(px / 1.8 / 16).toFixed(4)}rem` });
const controlRadius = (value: string) => ({
  "--control-radius": value,
  "--chip-radius": value,
});

/** A font app/layout.tsx loads, as an option for one of the three roles. */
const font = (property: string, id: string, label: string, hint: string) => ({
  id,
  label,
  hint,
  css: { [property]: `var(--font-${id})` },
});

const density = (id: string, label: string, pad: number, gap: number) => ({
  id,
  label,
  hint: `${pad}px padding, ${gap}px gap`,
  css: { "--card-pad": `${pad / 16}rem`, "--card-gap": `${gap / 16}rem` },
});

export const DESIGN_CHOICES = {
  "heading-font": {
    label: "Headline font",
    options: [
      font("--heading-font", "geist-sans", "Geist", "Clean and technical"),
      font("--heading-font", "red-hat-text", "Red Hat Text", "Friendly and open"),
      font("--heading-font", "plus-jakarta-sans", "Plus Jakarta Sans", "Modern and geometric"),
      font("--heading-font", "space-grotesk", "Space Grotesk", "Distinct tech character"),
    ],
  },
  "body-font": {
    label: "Body & label font",
    options: [
      font("--body-font", "inter", "Inter", "Classic interface font"),
      font("--body-font", "instrument-sans", "Instrument Sans", "Crisp and slightly narrow"),
      font("--body-font", "dm-sans", "DM Sans", "Round and geometric"),
    ],
  },
  "mono-font": {
    label: "Code font",
    options: [
      font("--mono-font", "geist-mono", "Geist Mono", "Matches Geist"),
      font("--mono-font", "source-code-pro", "Source Code Pro", "Light and open"),
      font("--mono-font", "jetbrains-mono", "JetBrains Mono", "Tall and sturdy"),
    ],
  },
  density: {
    label: "Layout density",
    options: [
      density("comfortable", "Comfortable", 24, 16),
      density("compact", "Compact", 12, 10),
      density("standard", "Standard", 16, 16),
      density("relaxed", "Relaxed", 32, 24),
    ],
  },
  "surface-radius": {
    label: "Card & surface radius",
    options: [
      { id: "soft", label: "Soft", hint: "22px", css: { "--radius": "0.75rem" } },
      { id: "standard", label: "Standard", hint: "16px", css: cardRadius(16) },
      { id: "medium", label: "Medium", hint: "12px", css: cardRadius(12) },
      { id: "sharp", label: "Sharp", hint: "6px", css: cardRadius(6) },
    ],
  },
  "control-radius": {
    label: "Button & chip radius",
    options: [
      {
        id: "mixed",
        label: "Mixed",
        hint: "12px buttons, pill chips",
        css: { "--control-radius": "0.75rem", "--chip-radius": "9999px" },
      },
      { id: "pill", label: "Pill", hint: "Fully round", css: controlRadius("9999px") },
      { id: "soft", label: "Soft", hint: "12px", css: controlRadius("0.75rem") },
      { id: "rounded", label: "Rounded", hint: "6px", css: controlRadius("0.375rem") },
    ],
  },
  "card-bookmark": {
    label: "Bookmark button",
    options: [
      { id: "shown", label: "Shown", hint: "Save from any card", css: { "--card-bookmark": "block" } },
      { id: "hidden", label: "Hidden", hint: "Save from the item's page", css: { "--card-bookmark": "none" } },
    ],
  },
  "card-tags": {
    label: "Category tags",
    options: [
      { id: "shown", label: "Shown", hint: "Tags along the card's foot", css: { "--card-tags": "flex" } },
      { id: "hidden", label: "Hidden", hint: "No tags on cards", css: { "--card-tags": "none" } },
    ],
  },
  "visit-button": {
    label: "Lime Visit button",
    options: [
      {
        id: "quiet",
        label: "Off",
        hint: "Lime on hover only",
        css: {
          "--outbound-soft": "var(--secondary)",
          "--outbound-soft-foreground": "var(--foreground)",
          "--outbound-soft-border": "var(--border)",
          "--outbound-soft-hover": "var(--highlight)",
        },
      },
      {
        id: "lime",
        label: "On",
        hint: "Always lime",
        css: {
          "--outbound-soft": "var(--highlight)",
          "--outbound-soft-foreground": "var(--highlight-foreground)",
          "--outbound-soft-border": "var(--highlight)",
          "--outbound-soft-hover": "var(--highlight-hover)",
        },
      },
    ],
  },
  /* Drawn by components/features/nav/Logo.tsx, so there is no CSS to set. */
  "brand-mark": {
    label: "Brand mark icon",
    options: [
      { id: "original", label: "Original", hint: "The Viberation mark", css: {} },
      { id: "bolt", label: "Bolt", hint: "Fast and direct", css: {} },
      { id: "spark", label: "Spark", hint: "The usual AI sign", css: {} },
      { id: "hub", label: "Hub", hint: "Tools, connected", css: {} },
      { id: "terminal", label: "Terminal", hint: "Made for builders", css: {} },
    ],
  },
  "lime-accent": {
    label: "Electric lime accent",
    options: [
      {
        id: "lime",
        label: "On",
        hint: "Lime on badges, highlights and launch buttons",
        css: { "--highlight": "#e4ff1a", "--highlight-hover": "#c7e000" },
      },
      {
        // Pale, because lime is also used as text on ink and as a fill on
        // primary, where primary itself would not show.
        id: "tint",
        label: "Off",
        hint: "A pale tint of the primary color instead",
        css: {
          "--highlight": "color-mix(in oklab, var(--primary) 18%, white)",
          "--highlight-hover": "color-mix(in oklab, var(--primary) 30%, white)",
        },
      },
    ],
  },
} as const satisfies Record<string, ChoiceSpec>;

export type DesignChoiceName = keyof typeof DESIGN_CHOICES;

export const DESIGN_CHOICE_NAMES = Object.keys(DESIGN_CHOICES) as [
  DesignChoiceName,
  ...DesignChoiceName[],
];

/**
 * The words the site calls itself by. Free text, so unlike everything else
 * here it is only ever rendered as text and never reaches the style block.
 */
export const DESIGN_TEXTS = {
  "brand-name": { label: "Brand name", stock: "Viberation", max: 24 },
  tagline: {
    label: "Tagline",
    stock: "Tools and learning for the next generation of AI builders.",
    max: 100,
  },
} as const;

export type DesignTextName = keyof typeof DESIGN_TEXTS;

export const DESIGN_TEXT_NAMES = Object.keys(DESIGN_TEXTS) as [
  DesignTextName,
  ...DesignTextName[],
];

/**
 * Pictures the site shows in one fixed place, picked from the media library.
 * Stored as the file's path in the media bucket; absent means `stock`, a file
 * in public/. Rendered as an image URL only, never in the style block.
 */
export const DESIGN_MEDIA = {
  "share-image": {
    label: "Social share picture",
    size: "1200 × 630",
    usedIn: "Shown when any page is shared",
    stock: "/opengraph-image.png",
  },
  "tool-hero": {
    label: "Tool page picture",
    size: "1600 × 900",
    usedIn: "On every tool page, behind its logo",
    stock: "/images/tool-hero.webp",
  },
} as const;

export type DesignMediaName = keyof typeof DESIGN_MEDIA;

export const DESIGN_MEDIA_NAMES = Object.keys(DESIGN_MEDIA) as [
  DesignMediaName,
  ...DesignMediaName[],
];

const cleanText = (value: string) => value.replace(/\s+/g, " ").trim();

/** Overrides only: a token left at its stock value is absent. */
export type DesignTokens = Partial<
  Record<DesignMode, Partial<Record<DesignTokenName, string>>>
> & {
  /** Option ids, for both modes. */
  choices?: Partial<Record<DesignChoiceName, string>>;
  text?: Partial<Record<DesignTextName, string>>;
  /** Paths in the media bucket. */
  media?: Partial<Record<DesignMediaName, string>>;
};

/** The two things a save can change: the colours in force, and the defaults. */
export type DesignState = { tokens: DesignTokens; defaults: DesignTokens };

/** #rrggbb, or #rrggbbaa for a colour with opacity. */
export const HEX_COLOUR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** Lower case, and without the alpha pair when it is fully opaque. */
export function normaliseColour(colour: string): string {
  const value = colour.toLowerCase();
  return value.length === 9 && value.endsWith("ff") ? value.slice(0, 7) : value;
}

/** 0–1. */
export function colourAlpha(colour: string): number {
  return colour.length === 9 ? parseInt(colour.slice(7), 16) / 255 : 1;
}

/** The same colour at a new opacity, 0–1. */
export function withAlpha(colour: string, alpha: number): string {
  const pair = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return normaliseColour(colour.slice(0, 7) + pair);
}

/** The settings columns the two halves of DesignState are stored in. */
export type DesignFieldGroup = "design_tokens" | "design_token_defaults";

/** The form field for one token in one mode. */
export function designFieldName(
  group: DesignFieldGroup,
  mode: DesignMode,
  name: DesignTokenName,
): string {
  return `${group}.${mode}.${name}`;
}

/** The form field for one choice. */
export function designChoiceFieldName(group: DesignFieldGroup, name: DesignChoiceName): string {
  return `${group}.choices.${name}`;
}

/** The form field for one piece of text. */
export function designTextFieldName(group: DesignFieldGroup, name: DesignTextName): string {
  return `${group}.text.${name}`;
}

/** The form field for one picture. */
export function designMediaFieldName(group: DesignFieldGroup, name: DesignMediaName): string {
  return `${group}.media.${name}`;
}

/** One group's fields out of a submitted form, as the shape the schema takes. */
export function designTokensFromForm(
  form: { get(key: string): unknown },
  group: DesignFieldGroup,
): Record<DesignMode | "choices" | "text" | "media", Record<string, unknown>> {
  const choices = Object.fromEntries(
    DESIGN_CHOICE_NAMES.map((name) => [
      name,
      form.get(designChoiceFieldName(group, name)) ?? undefined,
    ]),
  );
  const colours = Object.fromEntries(
    DESIGN_MODES.map((mode) => [
      mode,
      Object.fromEntries(
        DESIGN_TOKEN_NAMES.map((name) => [
          name,
          form.get(designFieldName(group, mode, name)) ?? undefined,
        ]),
      ),
    ]),
  ) as Record<DesignMode, Record<string, unknown>>;
  const text = Object.fromEntries(
    DESIGN_TEXT_NAMES.map((name) => [name, form.get(designTextFieldName(group, name)) ?? undefined]),
  );
  const media = Object.fromEntries(
    DESIGN_MEDIA_NAMES.map((name) => [
      name,
      form.get(designMediaFieldName(group, name)) ?? undefined,
    ]),
  );
  return { ...colours, choices, text, media };
}

/**
 * Narrows the stored JSON to known tokens with valid colours and known
 * choices, minus anything equal to stock.
 *
 * Colours and choices go into a <style> block, so nothing reaches it that is
 * not a registered name and a hex colour, whatever the column holds. Text
 * does not: see DESIGN_TEXTS.
 */
export function parseDesignTokens(value: unknown): DesignTokens {
  const out: DesignTokens = {};
  if (!value || typeof value !== "object") return out;

  for (const mode of DESIGN_MODES) {
    const stored = (value as Record<string, unknown>)[mode];
    if (!stored || typeof stored !== "object") continue;

    for (const name of DESIGN_TOKEN_NAMES) {
      const raw = (stored as Record<string, unknown>)[name];
      if (typeof raw !== "string" || !HEX_COLOUR.test(raw)) continue;

      const colour = normaliseColour(raw);
      if (colour === STOCK[mode][name]) continue;
      (out[mode] ??= {})[name] = colour;
    }
  }

  const choices = (value as Record<string, unknown>).choices;
  if (choices && typeof choices === "object") {
    for (const name of DESIGN_CHOICE_NAMES) {
      const id = (choices as Record<string, unknown>)[name];
      const [stock, ...others] = DESIGN_CHOICES[name].options;
      if (id === stock.id || !others.some((option) => option.id === id)) continue;
      (out.choices ??= {})[name] = id as string;
    }
  }

  const text = (value as Record<string, unknown>).text;
  if (text && typeof text === "object") {
    for (const name of DESIGN_TEXT_NAMES) {
      const raw = (text as Record<string, unknown>)[name];
      const { stock, max } = DESIGN_TEXTS[name];
      const clean = typeof raw === "string" ? cleanText(raw) : "";
      if (!clean || clean.length > max || clean === stock) continue;
      (out.text ??= {})[name] = clean;
    }
  }

  const media = (value as Record<string, unknown>).media;
  if (media && typeof media === "object") {
    for (const name of DESIGN_MEDIA_NAMES) {
      const path = (media as Record<string, unknown>)[name];
      if (typeof path === "string" && MEDIA_PATH.test(path)) (out.media ??= {})[name] = path;
    }
  }
  return out;
}

/** The text in force. */
export function resolveDesignText(tokens: DesignTokens, name: DesignTextName): string {
  return tokens.text?.[name] ?? DESIGN_TEXTS[name].stock;
}

/**
 * The same overrides with one text changed, exactly as typed: a draft may be
 * empty or end in a space halfway through a word. Saving cleans it.
 */
export function withDesignText(
  tokens: DesignTokens,
  name: DesignTextName,
  value: string,
): DesignTokens {
  return { ...tokens, text: { ...tokens.text, [name]: value } };
}

/** The URL of the picture in force: a pick from the library, or the shipped file. */
export function resolveDesignMedia(tokens: DesignTokens, name: DesignMediaName): string {
  const path = tokens.media?.[name];
  return path ? mediaUrl(path) : DESIGN_MEDIA[name].stock;
}

/** The same overrides with one picture changed. Null goes back to the shipped one. */
export function withDesignMedia(
  tokens: DesignTokens,
  name: DesignMediaName,
  path: string | null,
): DesignTokens {
  const media = { ...tokens.media };
  if (path) media[name] = path;
  else delete media[name];
  return { ...tokens, media };
}

/** Who the site says it is, for the logo, footer and page titles. */
export function resolveBrand(tokens: DesignTokens) {
  const name = resolveDesignText(tokens, "brand-name");
  return {
    name,
    /** The drawn wordmark spells the stock name only. */
    isStockName: name === DESIGN_TEXTS["brand-name"].stock,
    tagline: resolveDesignText(tokens, "tagline"),
    mark: resolveDesignChoice(tokens, "brand-mark").id,
  };
}

export type Brand = ReturnType<typeof resolveBrand>;

/** The colour in force for a token: the override, or what globals.css ships. */
export function resolveDesignToken(
  tokens: DesignTokens,
  mode: DesignMode,
  name: DesignTokenName,
): string {
  return tokens[mode]?.[name] ?? STOCK[mode][name];
}

/** The option in force for a choice: the pick, or what globals.css ships. */
export function resolveDesignChoice(tokens: DesignTokens, name: DesignChoiceName) {
  const options: ChoiceSpec["options"] = DESIGN_CHOICES[name].options;
  return options.find((option) => option.id === tokens.choices?.[name]) ?? options[0];
}

/** The same overrides with one choice changed. */
export function withDesignChoice(
  tokens: DesignTokens,
  name: DesignChoiceName,
  id: string,
): DesignTokens {
  // text is put back as typed: parsing would drop a half-written draft.
  const { text } = tokens;
  const next = parseDesignTokens({ ...tokens, choices: { ...tokens.choices, [name]: id } });
  return text ? { ...next, text } : next;
}

/**
 * Everything one mode is painted with, as custom properties for inline style.
 * Stock values are spelled out too, so a preview is right even when the page
 * around it has something else saved.
 */
export function designPreviewVars(
  tokens: DesignTokens,
  mode: DesignMode,
): Record<string, string> {
  return Object.assign(
    resolveDesignColours(tokens, mode),
    ...DESIGN_CHOICE_NAMES.map((name) => resolveDesignChoice(tokens, name).css),
  );
}

/** The same overrides with one token moved. Set to stock, it stops being one. */
export function withDesignToken(
  tokens: DesignTokens,
  mode: DesignMode,
  name: DesignTokenName,
  colour: string,
): DesignTokens {
  const { text } = tokens;
  const next = parseDesignTokens({ ...tokens, [mode]: { ...tokens[mode], [name]: colour } });
  return text ? { ...next, text } : next;
}

/**
 * Every colour in force in one mode, by custom property: stock, overrides,
 * and what they link to.
 */
export function resolveDesignColours(
  tokens: DesignTokens,
  mode: DesignMode,
): Record<string, string> {
  const colours: Record<string, string> = { ...STOCK[mode] };
  for (const [name, colour] of Object.entries(tokens[mode] ?? {})) {
    colours[name] = colour;
    for (const linked of DESIGN_TOKENS[name as DesignTokenName].linked) {
      colours[linked] = colour;
    }
  }
  return colours;
}

/**
 * The override stylesheet, or "" when nothing is overridden.
 *
 * Both selectors are one notch more specific than globals.css, so the
 * override wins wherever the two end up in <head>. The light one excludes
 * `.dark`: without that it outranks the stock `.dark` block too, and a
 * light-only override paints over dark mode.
 */
export function designTokensCss(tokens: DesignTokens): string {
  const selectors: Record<DesignMode, string> = {
    light: "html:root:not(.dark)",
    dark: "html.dark",
  };

  // Same in both modes, so one rule: still above globals.css's plain :root.
  const picked = DESIGN_CHOICE_NAMES.filter((name) => tokens.choices?.[name])
    .flatMap((name) => Object.entries(resolveDesignChoice(tokens, name).css))
    .map(([property, value]) => `${property}:${value}`)
    .join(";");
  const choices = picked ? `html:root{${picked}}` : "";

  const colours = DESIGN_MODES.map((mode) => {
    const declarations = Object.entries(tokens[mode] ?? {})
      .flatMap(([name, colour]) => {
        const spec: TokenSpec = DESIGN_TOKENS[name as DesignTokenName];
        return [
          `${name}:${colour}`,
          ...spec.linked.map((linked) => `${linked}:${colour}`),
          ...Object.entries(spec.derived ?? {}).map(
            ([derived, css]) => `${derived}:${css[mode]}`,
          ),
        ];
      })
      .join(";");
    return declarations ? `${selectors[mode]}{${declarations}}` : "";
  }).join("");
  return choices + colours;
}

/** WCAG AA for normal-size text. */
const AA_NORMAL = 4.5;

/**
 * What the browser paints behind a see-through page background.
 * ponytail: Chrome's values; other engines differ by a shade, which only
 * matters to a background that is mostly transparent.
 */
const CANVAS: Record<DesignMode, string> = { light: "#ffffff", dark: "#121212" };

/** Text token, then the ground it is set on. */
const CONTRAST_CHECKS: readonly (readonly [string, string])[] = [
  ["--foreground", "--background"],
  ["--muted-foreground", "--background"],
  ["--primary", "--background"],
  ["--card-foreground", "--card"],
  ["--muted-foreground", "--card"],
  ["--primary", "--card"],
  ["--primary", "--secondary"],
  ["--secondary-foreground", "--background"],
  ["--secondary-foreground", "--card"],
  ["--secondary-foreground", "--secondary"],
  ["--primary-foreground", "--primary"],
];

const CONTRAST_LABELS: Record<string, string> = {
  "--card-foreground": "Card text",
  "--primary-foreground": "Button label",
  "--secondary": "Muted surface",
};

const contrastLabel = (name: string) =>
  CONTRAST_LABELS[name] ?? DESIGN_TOKENS[name as DesignTokenName].label;

/** `top` painted over an opaque `bottom`, as an opaque colour. */
function over(top: string, bottom: string): string {
  const alpha = colourAlpha(top);
  const [t, b] = [hexToRgb(top.slice(0, 7)), hexToRgb(bottom)];
  return rgbToHex([0, 1, 2].map((i) => t[i] * alpha + b[i] * (1 - alpha)) as [
    number,
    number,
    number,
  ]);
}

/**
 * The first text colour that drops under 4.5:1 on its ground, as a sentence
 * for the form. Null when everything still reads.
 *
 * Border is not checked: the shipped one is a 1.3:1 hairline by design, so
 * there is no bar to hold a replacement to.
 *
 * Colours with opacity are flattened first, the way they are painted: the
 * page background over the browser canvas, everything else over the page
 * background, and text over its own ground.
 */
export function designContrastProblem(tokens: DesignTokens): string | null {
  for (const mode of DESIGN_MODES) {
    // An override moves its linked tokens too, so they are checked as moved.
    const colours = resolveDesignColours(tokens, mode);
    const page = over(colours["--background"], CANVAS[mode]);
    const flat = (name: string) =>
      name === "--background" ? page : over(colours[name], page);

    for (const [text, ground] of CONTRAST_CHECKS) {
      const ratio = contrastRatio(over(colours[text], flat(ground)), flat(ground));
      if (ratio < AA_NORMAL) {
        return `${DESIGN_MODE_LABELS[mode]} mode: ${contrastLabel(text)} (${colours[text]}) on ${contrastLabel(ground)} (${colours[ground]}) is ${ratio.toFixed(1)}:1. It needs ${AA_NORMAL}:1 to stay readable.`;
      }
    }
  }
  return null;
}

/**
 * What a save changed, as a line for the history list. "" when nothing did.
 */
export function describeDesignChange(before: DesignState, after: DesignState): string {
  const changes: string[] = [];

  for (const [group, suffix] of [
    ["tokens", ""],
    ["defaults", " default"],
  ] as const) {
    for (const mode of DESIGN_MODES) {
      for (const name of DESIGN_TOKEN_NAMES) {
        const was = resolveDesignToken(before[group], mode, name);
        const now = resolveDesignToken(after[group], mode, name);
        if (was !== now) {
          changes.push(
            `${DESIGN_MODE_LABELS[mode]} ${DESIGN_TOKENS[name].label}${suffix}: ${was} to ${now}`,
          );
        }
      }
    }
    for (const name of DESIGN_CHOICE_NAMES) {
      const was = resolveDesignChoice(before[group], name);
      const now = resolveDesignChoice(after[group], name);
      if (was.id !== now.id) {
        changes.push(`${DESIGN_CHOICES[name].label}${suffix}: ${was.label} to ${now.label}`);
      }
    }
    for (const name of DESIGN_TEXT_NAMES) {
      const was = cleanText(resolveDesignText(before[group], name));
      const now = cleanText(resolveDesignText(after[group], name));
      if (was !== now) {
        changes.push(`${DESIGN_TEXTS[name].label}${suffix}: ${was} to ${now}`);
      }
    }
    for (const name of DESIGN_MEDIA_NAMES) {
      const [was, now] = [before[group], after[group]].map((tokens) => tokens.media?.[name]);
      if (was !== now) {
        const file = (path?: string) => path?.split("/")[1] ?? "original";
        changes.push(`${DESIGN_MEDIA[name].label}${suffix}: ${file(was)} to ${file(now)}`);
      }
    }
  }
  return changes.join("; ");
}
