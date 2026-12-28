/*
 * What the signed-out homepage picks by hand: the category groups, the hero's
 * workbench tabs, the three tracks and a few tools per group. Alias-free so it
 * runs under plain `node --test`.
 *
 * No counts and no durations in any of this copy (VIB-116), and no em dashes.
 */
import type { ToolCategory } from "./tool-categories.ts";

/** The walkthrough every "start here" button on the visitor pages opens. */
export const FIRST_WALKTHROUGH = "/walkthroughs/ship-your-first-web-project";

export type LandingGroup = "core" | "build" | "extend";

/**
 * The directory's filter pills. Three broad groups rather than the modal's
 * five (CATEGORY_GROUPS), because a visitor is choosing where to look, not
 * filing a tool. lib/landing.test.ts checks every category is in exactly one.
 */
export const LANDING_GROUPS: ReadonlyArray<{
  id: LandingGroup;
  label: string;
  categories: ReadonlyArray<ToolCategory>;
  spotlight: {
    heading: string;
    /** Tool slugs. One that no longer exists is left out. */
    tools: readonly string[];
    banner: {
      eyebrow: string;
      title: string;
      blurb: string;
      cta: string;
      href: string;
      /** What happens after the click, in three moves. */
      points: ReadonlyArray<{ title: string; text: string }>;
    };
  };
}> = [
  {
    id: "core",
    label: "Models and agents",
    categories: ["models", "chats", "desktop_apps", "agents", "skills"],
    spotlight: {
      heading: "Good places to start asking",
      tools: ["claude", "chatgpt", "gemini"],
      banner: {
        eyebrow: "Next step",
        title: "Give your agent a method to follow",
        blurb: "Add a skill and it stops guessing how you like things done.",
        cta: "Browse skills",
        href: "/skills",
        points: [
          {
            title: "Pick a skill",
            text: "Find one for the job you repeat most, like planning, debugging or design.",
          },
          {
            title: "Check it first",
            text: "Its page shows what it does, where it comes from and any security checks.",
          },
          {
            title: "Add it and ask",
            text: "Copy the install line for your agent, then ask for the work as usual.",
          },
        ],
      },
    },
  },
  {
    id: "build",
    label: "Build and code",
    categories: [
      "app_builders",
      "ides",
      "terminals",
      "clis",
      "frameworks",
      "templates",
    ],
    spotlight: {
      heading: "Describe it, then watch it get built",
      tools: ["lovable", "cursor", "claude-code"],
      banner: {
        eyebrow: "Free walkthrough",
        title: "Ship your first web project",
        blurb: "From a one-line idea to a link you can send, one step at a time.",
        cta: "Start step 1",
        href: FIRST_WALKTHROUGH,
        points: [
          {
            title: "Shape the idea",
            text: "Make it small enough to finish, then get your tools and folder ready.",
          },
          {
            title: "Build it with AI",
            text: "Paste each prompt, then use the checklist to see that it worked.",
          },
          {
            title: "Put it online",
            text: "Back it up on GitHub, pick a host and share your link.",
          },
        ],
      },
    },
  },
  {
    id: "extend",
    label: "Extend and ship",
    categories: ["hosting", "mcp_servers", "plugins", "workflows", "tools", "utilities"],
    spotlight: {
      heading: "Save data, connect apps, go live",
      tools: ["supabase", "vercel", "playwright-mcp"],
      banner: {
        eyebrow: "Free walkthrough",
        title: "Add a database with Supabase",
        blurb: "Plan it, lock it down, and show real data on your live site.",
        cta: "Start step 1",
        href: "/walkthroughs/add-a-database-with-supabase",
        points: [
          {
            title: "Plan what to save",
            text: "Decide what your app needs to remember before you touch a database.",
          },
          {
            title: "Create and lock it",
            text: "Set up a free project and a table, with its access rules in place.",
          },
          {
            title: "Connect your site",
            text: "Show saved data on a page, let visitors add to it, then go live.",
          },
        ],
      },
    },
  },
];

/**
 * The hero's workbench. Title, link and prompt come from the walkthrough
 * itself; a tab whose walkthrough is not published is left out.
 */
export const WORKBENCH: ReadonlyArray<{
  walkthrough: string;
  tab: string;
  tools: ReadonlyArray<{ slug: string; role: string }>;
  outcome: string;
}> = [
  {
    walkthrough: "ship-your-first-web-project",
    tab: "First project",
    tools: [
      { slug: "claude", role: "Ask" },
      { slug: "nextjs", role: "Build" },
      { slug: "vercel", role: "Go live" },
    ],
    outcome: "You finish with a live link to share",
  },
  {
    walkthrough: "build-an-agency-website",
    tab: "Agency site",
    tools: [
      { slug: "claude", role: "Write" },
      { slug: "lovable", role: "Build" },
      { slug: "resend", role: "Enquiries" },
    ],
    outcome: "You finish with a site clients can enquire on",
  },
  {
    walkthrough: "add-a-database-with-supabase",
    tab: "Database",
    tools: [
      { slug: "supabase", role: "Store" },
      { slug: "nextjs", role: "Show" },
      { slug: "vercel", role: "Go live" },
    ],
    outcome: "You finish with an app that remembers things",
  },
];

/** Section 03's three personas, as tracks a visitor can switch between. */
export const TRACKS = [
  {
    id: "starting",
    name: "Just starting",
    hint: "You've used ChatGPT and want to build something",
    title: "Go from a chat window to a real website.",
    blurb:
      "Start with an idea small enough to finish. Each step gives you a prompt to paste, tells you what should happen, and helps when it doesn't.",
    tags: ["Plain English", "Copyable prompts", "No code needed"],
    cta: "Start the walkthrough",
    href: FIRST_WALKTHROUGH,
  },
  {
    id: "shipping",
    name: "Already shipping",
    hint: "Your projects work, your process doesn't",
    title: "Stop explaining the same thing every session.",
    blurb:
      "Turn the way you work into skills your agent loads by itself, and connect it to your tools without handing over the keys.",
    tags: ["Agent skills", "MCP servers", "Coding CLIs"],
    cta: "Explore skills",
    href: "/skills",
  },
  {
    id: "founder",
    name: "Founder, no dev background",
    hint: "You have the idea and need the first version",
    title: "Choose your tools before you commit to them.",
    blurb:
      "Put app builders side by side on pricing, features and who they suit, then build the first version with the one that fits.",
    tags: ["Pricing", "Features", "Best for"],
    cta: "Compare the tools",
    href: "/compare",
  },
] as const;
