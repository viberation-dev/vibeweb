/*
 * The lists on /about. Alias-free so lib/about.test.ts can check them under
 * plain `node --test`.
 *
 * The page is a set of promises, so each one must stay true of the site as it
 * runs: no testing schedule, no re-check schedule and no audit we do not do.
 * Same copy rules as lib/landing.ts: no counts, no em dashes.
 */
import { CHANGELOG } from "./changelog.ts";

/** How a tool gets listed, and stays right afterwards. */
export const LISTING_STAGES = [
  {
    id: "suggest",
    name: "Someone suggests it",
    hint: "You, or us while we're building",
    title: "Every suggestion gets read.",
    blurb:
      "Send the name, a link and one clear sentence on what it does. A person reads it and decides. Paying doesn't come into it, because there is nothing to pay for.",
    tags: ["Open to anyone", "No fee", "No account needed"],
    cta: "Suggest a tool",
    href: "/tools#submit-tool",
  },
  {
    id: "describe",
    name: "It gets a plain-words page",
    hint: "So you can rule it in or out",
    title: "You see what matters before you sign up.",
    blurb:
      "What it does, what it costs, where it runs and who it's best for. If you're stuck between two tools, put them side by side and look at the differences.",
    tags: ["Pricing", "Platform", "Best for"],
    cta: "Compare tools",
    href: "/compare",
  },
  {
    id: "correct",
    name: "It gets corrected",
    hint: "AI tools change, so pages have to",
    title: "Found a mistake? Tell us.",
    blurb:
      "Prices move and features come and go, so any page can fall behind. Point out what's wrong and it goes to an inbox a person reads. Always check the price on the tool's own site before you pay.",
    tags: ["Prices", "Features", "Broken links"],
    cta: "Report a mistake",
    href: "/contact#topic-correction",
  },
] as const;

/**
 * Newest first. `entry` is the title of the changelog entry the milestone
 * comes from, which is where its date is read, so neither can be made up.
 */
const MILESTONES = [
  {
    entry: "Skills you can read before you install",
    title: "Skills you can check before you install",
    text: "Read a skill's instructions, the tools it asks for and what security scanners found.",
  },
  {
    entry: "See any walkthrough prompt filled in",
    title: "Prompts you can see finished",
    text: "Open any walkthrough prompt as a completed example when you're not sure what to write.",
  },
  {
    entry: "Side-by-side comparisons",
    title: "Tools, side by side",
    text: "Put the tools you're choosing between next to each other and see where they differ.",
  },
] as const;

export function aboutMilestones() {
  return MILESTONES.map(({ entry, title, text }) => {
    const source = CHANGELOG.find((item) => item.title === entry);
    if (!source) throw new Error(`No changelog entry called "${entry}"`);
    return { title, text, date: source.date };
  });
}

/** "Dec 2026". Fixed locale so server and client agree. */
export function monthLabel(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
