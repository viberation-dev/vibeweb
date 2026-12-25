/*
 * Alias-free and dependency-free so it runs under plain `node --test`, like
 * lib/collections.ts.
 */

/** The guide in the spotlight on /learn, with the artwork from its own page. */
export const FEATURED_GUIDE = {
  slug: "mcp-server-trust",
  image: "/images/learn/mcp-trust-sandbox.webp",
  blurb:
    "An MCP server runs with your credentials. See what can really go wrong, how to limit what a server can touch, and what to check before you install one.",
} as const;

/**
 * One line per piece, for its card on /learn. A piece that is not listed
 * falls back to the opening of its text (contentPreview).
 *
 * ponytail: `content` has no summary column. Add one, with an admin field,
 * if staff need to write these without a pull request.
 */
export const LEARN_BLURBS: Readonly<Record<string, string>> = {
  "mcp-server-trust":
    "Limit what a third-party server can reach, and what to check before you install it.",
  "several-coding-clis":
    "Keep instruction files, sign-ins and settings from colliding when you use more than one.",
  "writing-skills":
    "Write one that fires when it should and still earns its place in three months.",
  "skills-explained":
    "What a skill changes, how to install one, and why most first skills do nothing.",
  "coding-clis-explained":
    "Agents that run your tests, read what broke and try again, with no pasting.",
  "mcp-servers-explained":
    "How your AI reaches a browser or a database, and what each connection costs you.",
  "global-or-project-config":
    "Decide what belongs to you, what belongs to the repo, and what to keep out of git.",
  "supabase-mcp-guide":
    "Let your AI read your schema and logs, with the two settings that keep it safe.",
  "playwright-mcp-guide":
    "Give your AI a real browser, plus four habits that keep page data small.",
  "what-an-agent-skill-is":
    "What is inside a SKILL.md folder, and when your agent decides to load it.",
  "writing-your-first-skill":
    "Turn the thing you keep typing into every session into a skill, step by step.",
  "installing-skills-safely":
    "What to read and what to check before a skill runs with your permissions.",
  "choosing-your-first-setup":
    "One model, one editor and one host: enough to start, without collecting tools.",
  "what-vibe-coding-is":
    "Building by describing what you want, and the habits that get it shipped.",
  "prompts-for-better-code":
    "Weak and better versions of the prompts you already write, side by side.",
  "git-commands-worth-memorising":
    "The everyday commands, the two that save you, and the one to be careful with.",
  "course-git-for-beginners":
    "A free video course on commits, branches and pull requests, from zero.",
  "course-fullstack-fundamentals":
    "Two free courses on how web apps fit together, so AI code stops being a black box.",
  "rls-is-the-boundary":
    "Why a check in your app code protects nothing, and where the rule belongs.",
  "why-ai-forgets-context":
    "Why rules stop being followed an hour in, and what helps, in order.",
  "reviewing-code-you-did-not-write":
    "Read the diff, check the edges, and catch what the happy path leaves out.",
  "help-setting-your-level":
    "What your level changes on Learn, and how to change it.",
  "help-saving-bookmarks":
    "Save tools and guides, then sort them into folders.",
  "help-creating-your-account":
    "What an account gets you, and the ways to sign up.",
  "help-tool-categories":
    "How the directory groups tools, and when to use tags instead.",
};
