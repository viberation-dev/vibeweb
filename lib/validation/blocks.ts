import { z } from "zod";

import { isMediaUrl } from "../media.ts";

/**
 * Authored content blocks, shared by walkthrough steps and guide bodies
 * (VIB-192).
 *
 * These started as `walkthroughs.steps` (§26 §1 taxonomy, MVP subset) and
 * moved here when guides took the same format. A second authoring shape for
 * the same six kinds is the pair that drifts: one of them gains a fix and
 * the other does not, and the bug surfaces in whichever surface nobody was
 * looking at.
 *
 * `checklist` is deliberately *not* here. Its ticks live in
 * `wizard_progress.checklist_state`, keyed by walkthrough and step, so it
 * only makes sense inside a runner. It stays in walkthrough.ts.
 *
 * Tested through its consumers: lib/validation/walkthrough.test.ts and
 * lib/validation/guide.test.ts.
 */

export const textBlock = z.object({
  kind: z.literal("text"),
  body: z.string().min(1),
});

/**
 * A section heading inside a guide (VIB-198).
 *
 * The block that makes the "On this page" rail possible: the outline is read
 * from these, not scraped out of rendered HTML, so the anchor an author sees
 * in the database is the anchor the link points at.
 *
 * `level` is 2 or 3 and nothing else — the page's `h1` is the title, and a
 * fourth level is a sign the section wanted to be its own piece. `eyebrow`
 * is the small line above a heading ("Step 02"), optional because only
 * sequential guides want one.
 */
export const headingBlock = z.object({
  kind: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3)]).default(2),
  title: z.string().min(1),
  eyebrow: z.string().min(1).optional(),
  /** One sentence set tight under the heading, before the section starts. */
  description: z.string().min(1).optional(),
  /** Shorter name for the "On this page" list, when the title is a long one. */
  nav: z.string().min(1).optional(),
});

export const calloutBlock = z.object({
  kind: z.literal("callout"),
  tone: z.enum(["info", "tip", "warning"]).default("info"),
  body: z.string().min(1),
});

export const promptOption = z.object({
  /** Short name on the picker, e.g. "Quick check". */
  title: z.string().min(1),
  prompt: z.string().min(1),
  /**
   * When to pick this version, what goes into it and where its answer goes.
   * Shown under the picker. A block with versions and no descriptions leaves
   * the reader guessing which one is theirs (docs/walkthrough-rules.md 6.1).
   */
  description: z.string().min(1).optional(),
});

/**
 * What goes in one blank of a prompt.
 *
 * The reader sees the tip as a tooltip on the blank, and the options in the
 * filled-in example. See docs/walkthrough-rules.md for what a good one says.
 */
export const promptPlaceholder = z.object({
  /** The blank exactly as written in the prompt, brackets included. */
  token: z.string().regex(/^\[[^\[\]\n]+\]$/, "A token is one [bracketed] span."),
  /** The words before the blank on its line, without the colon. */
  label: z.string().min(1).optional(),
  tip: z.string().min(1),
  /** Example answers; the first is the one the filled-in example opens on. */
  options: z.array(z.string().min(1)).min(1),
  /**
   * The answer for each value of a walkthrough setting, where the page
   * already knows it. Both values are required: a blank filled in for one
   * reader and left open for another is two different prompts.
   */
  setting: z
    .object({
      owner: z.object({ mine: z.string().min(1), client: z.string().min(1) }).optional(),
    })
    .optional(),
});

export const promptBlock = z.object({
  kind: z.literal("prompt"),
  /** What to do with it — "Paste this into Claude Code", etc. */
  label: z.string().min(1),
  /**
   * The single prompt. Still required when `prompts` is set: builds from
   * before VIB-160 only read this field, and the one Supabase project serves
   * production and previews, so new content has to stay readable by them.
   */
  prompt: z.string().min(1),
  /** Two or more versions to choose between (VIB-160). Wins over `prompt`. */
  prompts: z.array(promptOption).min(2).optional(),
  /**
   * Hints for the blanks, shared by every version of the prompt. Optional so
   * content written before it still parses; a bracketed span with no hint
   * renders as plain text.
   */
  placeholders: z.array(promptPlaceholder).optional(),
  /**
   * A reply to the AI's last answer, not the start of a conversation. It only
   * makes sense in the chat the reader already has open, so it is shown with
   * a "same chat" note instead of links that would open a new, empty one.
   */
  followUp: z.boolean().optional(),
});

export const codeBlock = z.object({
  kind: z.literal("code"),
  language: z.string().default("bash"),
  /** What the command does, shown beside the language. */
  title: z.string().min(1).optional(),
  code: z.string().min(1),
  /** What a correct run looks like, shown beside the command (§31). */
  expected: z.string().optional(),
});

/**
 * An authored link. Site-relative paths or https only: the value becomes an
 * href, and a `javascript:` or protocol-relative one would run or leave the
 * site on a visitor's click.
 */
export const linkHref = z
  .string()
  .refine(
    (href) => (href.startsWith("/") && !href.startsWith("//")) || href.startsWith("https://"),
    "Links are site paths starting with / or https:// URLs.",
  );

export const linksBlock = z.object({
  kind: z.literal("links"),
  links: z.array(z.object({ label: z.string().min(1), href: linkHref })).min(1),
});

/**
 * Blocks allowed inside a tab. No checklists or nested tabs: task ids stay
 * top-level. No headings either — the outline is built from the top level,
 * and a rail entry that jumps to a heading hidden behind an unselected tab
 * is a broken link that looks like a working one.
 */
export const nestedBlockSchema = z.discriminatedUnion("kind", [
  textBlock,
  calloutBlock,
  promptBlock,
  codeBlock,
  linksBlock,
]);

/**
 * Alternatives the reader picks one of, such as their operating system or a
 * host (VIB-162). With `detect: "os"`, tab keys are `windows`, `macos` and
 * `linux`, and the runner opens the visitor's own system first.
 */
export const tabsBlock = z.object({
  kind: z.literal("tabs"),
  label: z.string().min(1),
  detect: z.literal("os").optional(),
  tabs: z
    .array(
      z.object({
        key: z.string().min(1).regex(/^[a-z0-9-]+$/),
        title: z.string().min(1),
        blocks: z.array(nestedBlockSchema).min(1),
      }),
    )
    .min(2),
});

/**
 * Install tabs for one MCP server, generated rather than authored (VIB-217).
 *
 * The author names the server and what runs it; which clients exist and what
 * each one's panel says comes from MCP_CLIENTS. Before this, every guide
 * carried its own copy of the same three commands, and a vendor moving a path
 * meant an edit per guide with one of them missed.
 *
 * **Local (stdio) servers only** — ones with a command to run, which is what
 * `command` is. For a remote server, reach for `mcp_connect` below.
 *
 * Expands into a `tabs` block at render time, so it is top-level only for the
 * same reason `tabs` is: a rail entry pointing inside an unselected tab is a
 * broken link that looks like a working one.
 */
export const mcpInstallBlock = z.object({
  kind: z.literal("mcp_install"),
  /** The name the server gets in config, e.g. `playwright`. */
  server: z.string().min(1),
  /** What runs it, e.g. `npx @playwright/mcp@latest`. */
  command: z.string().min(1),
  label: z.string().min(1).default("Install it in"),
  /**
   * Which clients to show, in order. Omitted means every client that can run
   * a local server — the right default, and one that grows on its own when a
   * client is added to the matrix.
   *
   * Not narrowed to `McpClientId` here: this schema parses whatever a
   * migration wrote, and an id that no longer exists should fail in
   * mcpInstallTabs with a name to grep for, not vanish into a `catch`.
   */
  clients: z.array(z.string().min(1)).min(1).optional(),
});

/**
 * Connect tabs for one remote MCP server (VIB-218).
 *
 * `mcp_install`'s sibling rather than a flag on it, because a remote server is
 * a different question per client rather than a variation on the same one.
 * Claude Desktop writes a config file for a local server and sends you to a
 * settings screen for a remote one. The URL field is spelled `url`,
 * `serverUrl` or `httpUrl` depending on the client. And the two clients that
 * cannot run a local server at all take a remote one happily, so even the
 * default list of tabs is different.
 *
 * `url` is authored as-is, placeholders included: a server whose endpoint
 * carries a project ref wants `YOUR_PROJECT_REF` in the tab, not a fake one.
 */
export const mcpConnectBlock = z.object({
  kind: z.literal("mcp_connect"),
  server: z.string().min(1),
  /** The https:// endpoint. */
  url: z.string().min(1),
  label: z.string().min(1).default("Connect it in"),
  clients: z.array(z.string().min(1)).min(1).optional(),
});

/**
 * Where each coding CLI keeps its settings and instructions (VIB-221).
 *
 * Generated from CODING_CLIS, for the same reason `mcp_install` is generated
 * from MCP_CLIENTS: the scope guide needs exactly that table, and authoring
 * it into the guide would put a second copy of those paths in the database.
 */
export const cliConfigBlock = z.object({
  kind: z.literal("cli_config"),
  label: z.string().min(1).default("Look it up for"),
  clis: z.array(z.string().min(1)).min(1).optional(),
});

/**
 * Install tabs for one skill, generated from SKILL_AGENTS (VIB-225).
 *
 * The fourth generated kind. A skill lives in a GitHub repo, so that is what
 * the author names; which agents exist, which take a command and which take a
 * ZIP upload comes from the matrix.
 */
export const skillInstallBlock = z.object({
  kind: z.literal("skill_install"),
  owner: z.string().min(1),
  repo: z.string().min(1),
  /** One skill from a repo holding several. Omitted installs the lot. */
  skill: z.string().min(1).nullish(),
  label: z.string().min(1).default("Install it in"),
  agents: z.array(z.string().min(1)).min(1).optional(),
});

/** A file in `public/` or our own media library, never another site's URL. */
const assetPath = z
  .string()
  .refine(
    (src) => /^\/(?!\/)[\w./-]+$/.test(src) || isMediaUrl(src),
    "Media is a file in public/ (starts with /) or a URL from the media library.",
  );

/**
 * The 2026-12 article template's own blocks.
 *
 * Field names reuse `title`, `body`, `label`, `description`, `prompt` and
 * `code` on purpose: those are the keys `content_blocks_text` indexes, so
 * what a reader sees in these blocks is searchable with no migration.
 */

/** Two to six short points side by side: risks, options, parts of a whole. */
export const cardsBlock = z.object({
  kind: z.literal("cards"),
  cards: z
    .array(
      z.object({
        eyebrow: z.string().min(1).optional(),
        title: z.string().min(1),
        body: z.string().min(1),
        /** Tints the card. For the one the section is really about. */
        highlight: z.boolean().optional(),
      }),
    )
    .min(2)
    .max(6),
});

/** Ticked points. Things to do, not steps in order. */
export const listBlock = z.object({
  kind: z.literal("list"),
  items: z.array(z.object({ body: z.string().min(1) })).min(1),
});

export const figureBlock = z.object({
  kind: z.literal("figure"),
  src: assetPath,
  alt: z.string().min(1),
  /** The caption under the picture. */
  body: z.string().min(1).optional(),
  /** Small print beside the caption, e.g. "Fig 1.1 · Sandbox model". */
  label: z.string().min(1).optional(),
  /** Numbered parts of a diagram, in a strip under it. */
  legend: z
    .array(
      z.object({
        title: z.string().min(1),
        body: z.string().min(1),
        highlight: z.boolean().optional(),
      }),
    )
    .min(1)
    .optional(),
  /** Set to offer a full-size view, titled with this. */
  title: z.string().min(1).optional(),
});

/** A self-hosted screencast. `src` is required: a player needs a recording. */
export const videoBlock = z.object({
  kind: z.literal("video"),
  src: z.union([assetPath, z.string().regex(/^https:\/\//)]),
  poster: assetPath,
  /** What the picture shows, for anyone who cannot see it. */
  alt: z.string().min(1),
  /** Whole seconds. Shown before the file has loaded. */
  duration: z.number().int().positive(),
  /** WebVTT captions. */
  captions: assetPath.optional(),
  chapters: z
    .array(z.object({ start: z.number().int().min(0), title: z.string().min(1) }))
    .min(1)
    .optional(),
  transcript: z
    .array(z.object({ start: z.number().int().min(0), body: z.string().min(1) }))
    .min(1)
    .optional(),
});

/** The same command two or more ways, each with a verdict under it. */
export const codeChoicesBlock = z.object({
  kind: z.literal("code_choices"),
  /** Names the choice for screen readers. */
  label: z.string().min(1),
  choices: z
    .array(
      z.object({
        title: z.string().min(1),
        code: z.string().min(1),
        body: z.string().min(1),
        tone: z.enum(["good", "bad"]).default("good"),
      }),
    )
    .min(2),
});

/**
 * Tick what applies, get a risk level and prompts that match.
 *
 * A prompt marks where a ticked box adds text with a `{slot}`; an insert
 * fills it when every toggle in `when` is ticked, and it vanishes otherwise.
 */
export const auditBlock = z
  .object({
    kind: z.literal("audit"),
    /** Its name in "Included in this guide". */
    label: z.string().min(1).default("Audit builder"),
    toggles: z
      .array(
        z.object({
          key: z.string().regex(/^[a-z0-9-]+$/),
          title: z.string().min(1),
          checked: z.boolean().optional(),
        }),
      )
      .min(1),
    prompts: z
      .array(
        z.object({
          title: z.string().min(1),
          prompt: z.string().min(1),
          inserts: z
            .array(
              z.object({
                slot: z.string().regex(/^\{[a-z0-9-]+\}$/),
                when: z.array(z.string()).min(1),
                body: z.string().min(1),
              }),
            )
            .optional(),
        }),
      )
      .min(1),
  })
  .superRefine((block, ctx) => {
    const keys = new Set(block.toggles.map((toggle) => toggle.key));
    for (const prompt of block.prompts) {
      for (const slot of prompt.prompt.match(/\{[a-z0-9-]+\}/g) ?? []) {
        if (!prompt.inserts?.some((insert) => insert.slot === slot)) {
          ctx.addIssue({ code: "custom", message: `${slot} has no insert` });
        }
      }
      for (const insert of prompt.inserts ?? []) {
        if (!prompt.prompt.includes(insert.slot)) {
          ctx.addIssue({ code: "custom", message: `${insert.slot} is not in the prompt` });
        }
        for (const key of insert.when) {
          if (!keys.has(key)) ctx.addIssue({ code: "custom", message: `No toggle "${key}"` });
        }
      }
    }
  });

/** Every kind both surfaces render. */
export const sharedBlockSchema = z.discriminatedUnion("kind", [
  textBlock,
  headingBlock,
  calloutBlock,
  promptBlock,
  codeBlock,
  linksBlock,
  tabsBlock,
  mcpInstallBlock,
  mcpConnectBlock,
  cliConfigBlock,
  skillInstallBlock,
  cardsBlock,
  listBlock,
  figureBlock,
  videoBlock,
  codeChoicesBlock,
  auditBlock,
]);

export type SharedBlock = z.infer<typeof sharedBlockSchema>;
export type BlockOf<K extends SharedBlock["kind"]> = Extract<SharedBlock, { kind: K }>;
export type NestedBlock = z.infer<typeof nestedBlockSchema>;
export type TabsBlock = z.infer<typeof tabsBlock>;
