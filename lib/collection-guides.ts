/*
 * The written half of a collection's page: what order to use the tools in,
 * what each is for, a checklist and a prompt to start with. A repo constant,
 * like lib/category-guides.ts, keyed by collection slug.
 *
 * What is IN a collection stays in the database. A step naming a tool that
 * has left the collection is skipped, a tool with no step is listed under
 * "Also in this stack", and a collection with no entry here still renders.
 *
 * Alias-free apart from types, so it runs under plain `node --test`.
 */
import type { RoleLevel } from "@/lib/role-level";

export type CollectionGuide = {
  level: RoleLevel;
  /** The snapshot panel. Keep each to a few words. */
  finish: string;
  bestFor: string;
  /** Where the work ends up, so a reader can judge the lock-in. */
  livesIn: string;
  steps: {
    title: string;
    body: string;
    /** In order. `label` is what this step does, `role` how this tool does it. */
    tools: readonly { slug: string; label: string; role: string }[];
  };
  checklist: {
    title: string;
    items: readonly { label: string; note: string }[];
  };
  prompt: {
    /** Where it goes: "Paste this into Claude first". */
    title: string;
    /** No [blanks]: it asks the reader questions instead. */
    text: string;
    note: string;
  };
  /** Learn slugs, shown after any guides already in the collection. */
  reads: readonly string[];
  /** A walkthrough covering the same job in full. */
  walkthrough?: string;
  next: { slug: string; title: string; body: string };
};

export const COLLECTION_GUIDES: Readonly<Record<string, CollectionGuide>> = {
  "starter-set": {
    level: "beginner",
    finish: "A live link to share",
    bestFor: "Your first web project",
    livesIn: "Your own files and repo",
    steps: {
      title: "Plan it, build it, put it online",
      body: "Open one tool at a time. Settle the plan in Claude, build it with Grok Build (formerly Cursor), then let Vercel turn it into a link.",
      tools: [
        {
          slug: "claude",
          label: "Plan",
          role: "Talk the idea through until you have a short brief: who it is for, what is on the page, and what you are leaving out.",
        },
        {
          slug: "cursor",
          label: "Build",
          role: "Open an empty folder, paste the brief into the agent, and ask for one piece at a time. Check each piece before asking for the next.",
        },
        {
          slug: "vercel",
          label: "Publish",
          role: "Connect your GitHub repository once. After that, every push puts the new version online.",
        },
      ],
    },
    checklist: {
      title: "From idea to live link",
      items: [
        {
          label: "Read what vibe coding actually is",
          note: "It covers the habits that keep a first project moving.",
        },
        {
          label: "Get a one-page brief out of Claude",
          note: "Use the starter prompt here and answer its questions.",
        },
        {
          label: "Build the first version with Grok Build",
          note: "Run it on your own computer and click through it.",
        },
        {
          label: "Push to GitHub and connect Vercel",
          note: "Open the live link on your phone, then send it to someone.",
        },
      ],
    },
    prompt: {
      title: "Paste this into Claude first",
      text: `I want to build my first web project and put it online. I am new to this, so use plain English.

Before you write any code:
1. Ask me three short questions about what it should do and who it is for.
2. Suggest the smallest version worth putting online, and list what we are leaving out.
3. Write it up as a one-page brief I can paste into Grok Build, with the build split into small steps I can check one at a time.`,
      note: "Works on Claude's free plan",
    },
    reads: [],
    walkthrough: "ship-your-first-web-project",
    next: {
      slug: "ship-your-first-web-project",
      title: "Give the next one a database",
      body: "Once your first page is live, this stack adds ready-made components and somewhere to save data.",
    },
  },

  "starter-set-intermediate": {
    level: "intermediate",
    finish: "An app with real data",
    bestFor: "Your second project",
    livesIn: "Your repo and database",
    steps: {
      title: "Set the base, add data, let the agent work",
      body: "Start from a framework the agent knows well, give it a real backend, then hand it small jobs you can review.",
      tools: [
        {
          slug: "nextjs",
          label: "Set the base",
          role: "Start a fresh app and commit it before the agent touches anything, so you always have a clean point to return to.",
        },
        {
          slug: "supabase",
          label: "Add the backend",
          role: "Create the tables, sign-in and row level security rules first. The rest of the app follows their shape.",
        },
        {
          slug: "claude-code",
          label: "Build",
          role: "Ask for a plan, agree it, then let it edit and run the project. Review the diff before every commit.",
        },
      ],
    },
    checklist: {
      title: "Set up for a project that lasts",
      items: [
        {
          label: "Commit an empty Next.js app",
          note: "Everything the agent does after this is easy to undo.",
        },
        {
          label: "Write your rules in CLAUDE.md",
          note: "Commands, conventions and what not to touch, so you say it once.",
        },
        {
          label: "Turn on row level security for each table",
          note: "Do it when you create the table, not before launch.",
        },
        {
          label: "Ship one feature end to end",
          note: "One table, one form, one page. Then add the next.",
        },
      ],
    },
    prompt: {
      title: "Paste this into Claude Code first",
      text: `Read this project and tell me what is already here. Do not change anything yet.

Then help me plan the first feature:
1. Ask me what a user should be able to do, and what data we need to keep.
2. Propose the Supabase tables and the row level security rules for each one.
3. List the files you will add or change, in the order you will do them.

Wait for my go-ahead. After that, do one step at a time and tell me how to check it.`,
      note: "Run it from your project folder",
    },
    reads: [],
    walkthrough: "add-a-database-with-supabase",
    next: {
      slug: "mcp-context-powerups",
      title: "Let your agent see more than the code",
      body: "MCP servers connect it to your database, your browser and your issues, so you stop pasting things in.",
    },
  },

  "starter-set-expert": {
    level: "expert",
    finish: "An agent you control",
    bestFor: "Building your own tooling",
    livesIn: "Your own repo",
    steps: {
      title: "Small commits, your own agent, proof it works",
      body: "Get used to reviewing AI changes as commits, build an agent for the job you repeat, then have it check its work in a browser.",
      tools: [
        {
          slug: "aider",
          label: "Work in commits",
          role: "Each AI edit lands as its own git commit, so you can read, revert or bisect it like anyone else's work.",
        },
        {
          slug: "claude-agent-sdk",
          label: "Build an agent",
          role: "Script the task you keep repeating, with only the tools and permissions that task needs.",
        },
        {
          slug: "playwright-mcp",
          label: "Verify",
          role: "Give the agent a browser so it can open the page and test the change instead of assuming it worked.",
        },
      ],
    },
    checklist: {
      title: "Before you give an agent more rope",
      items: [
        {
          label: "Pick one task you repeat every week",
          note: "Narrow and boring is ideal. It is easier to tell when it is wrong.",
        },
        {
          label: "List what the agent may touch",
          note: "Files, commands and network access. Leave everything else off.",
        },
        {
          label: "Check your row level security rules",
          note: "Test them as a signed-out visitor and as a second user.",
        },
        {
          label: "Make it prove the result",
          note: "A passing test or a browser check, not a summary.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your agent first",
      text: `I want to turn a task I repeat into a small agent built with the Claude Agent SDK.

Before writing code:
1. Ask me what the task is, what it reads, what it changes, and how I know it went well.
2. Propose the smallest set of tools and permissions it needs, and say what you are leaving out and why.
3. List the ways it could do damage and how each one is prevented.
4. Describe a check it must pass before it reports success.

Then build the smallest version that handles one real example.`,
      note: "Works in any coding agent",
    },
    reads: ["mcp-server-trust"],
    next: {
      slug: "terminal-coding-agents",
      title: "Compare the other terminal agents",
      body: "See how Claude Code, Codex, OpenCode and Gemini CLI differ before you settle on one.",
    },
  },

  "ship-your-first-web-project": {
    level: "beginner",
    finish: "A live app with a database",
    bestFor: "A project people sign in to",
    livesIn: "Your repo and database",
    steps: {
      title: "One layer at a time, in this order",
      body: "Get each layer working before you add the next. When something breaks, you will know which layer did it.",
      tools: [
        {
          slug: "nextjs",
          label: "Start the app",
          role: "Create the project and get a plain page showing on your own computer.",
        },
        {
          slug: "shadcn-ui",
          label: "Add the interface",
          role: "Copy in the buttons, forms and dialogs you need. The code is yours, so your AI tool can edit it.",
        },
        {
          slug: "supabase",
          label: "Save data",
          role: "Add a table and sign-in, with rules that decide who can read each row.",
        },
        {
          slug: "vercel",
          label: "Go live",
          role: "Connect the repository and every branch gets its own link to check before it goes live.",
        },
      ],
    },
    checklist: {
      title: "From empty folder to real URL",
      items: [
        {
          label: "Get a blank app running locally",
          note: "Commit it before you change anything.",
        },
        {
          label: "Put it online while it is still empty",
          note: "Deploying early means launch day has no surprises.",
        },
        {
          label: "Build one screen that saves something",
          note: "Add the table and its security rules together.",
        },
        {
          label: "Ask one person to try it",
          note: "Watch where they get stuck and fix that first.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your AI tool first",
      text: `Help me ship a small web app with Next.js, shadcn/ui, Supabase and Vercel. I want it live early and improved from there.

Before you write any code:
1. Ask me what the app does and what one thing a visitor must be able to do.
2. Suggest a first version with one main screen and one table.
3. Give me the steps in this order: app running locally, deployed, interface, database, sign-in.

For each step, tell me what to do, how to check it worked, and when to commit.`,
      note: "Works in any AI coding tool",
    },
    reads: ["what-vibe-coding-is"],
    walkthrough: "ship-your-first-web-project",
    next: {
      slug: "ui-design-engineering",
      title: "Make it look like yours",
      body: "Swap the default AI look for a clear visual direction, using components you can edit.",
    },
  },

  "free-tier-only": {
    level: "beginner",
    finish: "A working app, no bill",
    bestFor: "Testing an idea cheaply",
    livesIn: "Your repo and accounts",
    steps: {
      title: "A full app on free plans",
      body: "An editor, a database, hosting and email. Each one is useful before you pay, so you can prove the idea first.",
      tools: [
        {
          slug: "vs-code",
          label: "Write",
          role: "Your editor, free for good. Add an AI extension when you want one.",
        },
        {
          slug: "supabase",
          label: "Store",
          role: "Database, sign-in and file storage from one account, so there is less to set up.",
        },
        {
          slug: "vercel",
          label: "Host",
          role: "Puts your project online from GitHub. The free Hobby plan is for personal, non-commercial projects, and it can pause your site if you go over its limits.",
        },
        {
          slug: "resend",
          label: "Send email",
          role: "Handles sign-in links and receipts, once there are people to send them to.",
        },
      ],
    },
    checklist: {
      title: "Keep it free on purpose",
      items: [
        {
          label: "Check each free plan's limits",
          note: "Pricing pages change. Look before you build around one.",
        },
        {
          label: "Leave the payment card off",
          note: "With no card on file, a mistake is far less likely to become a bill.",
        },
        {
          label: "Turn on usage alerts where they exist",
          note: "You want to hear about a limit before your visitors do.",
        },
        {
          label: "Decide what would make you upgrade",
          note: "Real users or real income, not a nicer dashboard.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your AI tool first",
      text: `I want to build a small web app using only free plans: VS Code, Supabase, Vercel and Resend.

Before you write any code:
1. Ask me what the app does and roughly how many people will use it at first.
2. Tell me which free plan I would outgrow first, and what to check on its pricing page today.
3. Suggest a design that keeps usage low, such as caching pages and avoiding background jobs.
4. Give me a build order where every step works before the next begins.`,
      note: "Works in any AI coding tool",
    },
    reads: ["choosing-your-first-setup", "git-commands-worth-memorising"],
    walkthrough: "add-a-database-with-supabase",
    next: {
      slug: "open-source-indie-kit",
      title: "Prefer tools you can host yourself?",
      body: "The open-source kit covers agents, components and search with code you can read and fork.",
    },
  },

  "local-ai-stack": {
    level: "intermediate",
    finish: "A project an agent can work in",
    bestFor: "Everyday coding with AI",
    livesIn: "Your own computer",
    steps: {
      title: "Turn a plain folder into a workspace",
      body: "Start with the editor and the agent. Add skills and a browser once you notice what you keep repeating.",
      tools: [
        {
          slug: "vs-code",
          label: "See the work",
          role: "Keep the project open here so you can read every change the agent makes.",
        },
        {
          slug: "claude-code",
          label: "Do the work",
          role: "Runs in the terminal beside your editor. It reads files, makes edits and runs your commands.",
        },
        {
          slug: "agent-skills",
          label: "Teach it your way",
          role: "Turn instructions you keep retyping into a folder the agent loads when the task matches.",
        },
        {
          slug: "playwright-mcp",
          label: "Let it check",
          role: "Gives the agent a browser, so it can open the page and confirm the change works.",
        },
      ],
    },
    checklist: {
      title: "Get the folder agent-ready",
      items: [
        {
          label: "Put the project in git",
          note: "Commit first, so any change can be undone.",
        },
        {
          label: "Write a short CLAUDE.md",
          note: "How to run it, how to test it, and your house rules.",
        },
        {
          label: "Turn one repeated request into a skill",
          note: "If you have typed it three times, it qualifies.",
        },
        {
          label: "Ask the agent to test a page itself",
          note: "It should open the browser and report what it saw.",
        },
      ],
    },
    prompt: {
      title: "Paste this into Claude Code first",
      text: `Look through this project and help me set it up so you can work in it well. Do not change any code yet.

1. Tell me how the project runs, how it is tested, and anything that looks broken.
2. Draft a short CLAUDE.md with the commands, the conventions you can see, and what you should never touch. Ask me about anything you are guessing.
3. Suggest one task here that is worth turning into a skill, and say why.

Show me the draft before you save it.`,
      note: "Run it from your project folder",
    },
    reads: [],
    next: {
      slug: "mcp-context-powerups",
      title: "Connect the rest of your tools",
      body: "Add GitHub, your database and your docs, so the agent can look things up for itself.",
    },
  },

  "solo-saas-launch-stack": {
    level: "beginner",
    finish: "A product people can sign up to",
    bestFor: "One person, one product",
    livesIn: "Atoms, with GitHub sync",
    steps: {
      title: "Scope it, build it, tell people",
      body: "It is easy to stall on scope before you ever get to the code. Decide what the first version leaves out, then build only that.",
      tools: [
        {
          slug: "claude",
          label: "Scope",
          role: "Pin down the one job people would pay for, the data it needs, and the words on the landing page.",
        },
        {
          slug: "atoms",
          label: "Build",
          role: "Turn the brief into an app with logins, a database and payments, approving each stage as it goes.",
        },
        {
          slug: "resend",
          label: "Stay in touch",
          role: "Send the emails a product needs: the welcome, the sign-in link and the receipt.",
        },
        {
          slug: "product-launch-video",
          label: "Launch",
          role: "Give your agent the product link and get a short demo video for launch day.",
        },
      ],
    },
    checklist: {
      title: "From idea to first signup",
      items: [
        {
          label: "Write down what version one leaves out",
          note: "Keep the list. It is your roadmap later.",
        },
        {
          label: "Build the one paid workflow",
          note: "Sign up, do the thing, pay. Nothing else yet.",
        },
        {
          label: "Test the emails on a real inbox",
          note: "Check the spam folder too, with your own domain verified.",
        },
        {
          label: "Record the demo and share the link",
          note: "Show the result in the first few seconds.",
        },
      ],
    },
    prompt: {
      title: "Paste this into Claude first",
      text: `Help me scope a small paid product that I can build and launch alone.

Before suggesting features:
1. Ask me who it is for, what they do today instead, and why they would pay.
2. Reduce it to one workflow, and list everything we are leaving out of version one.
3. Describe the data it stores and who is allowed to see each part.
4. List the emails it has to send and what triggers each one.

Finish with a one-page brief I can paste into an app builder, and a headline that says what the customer gets.`,
      note: "Works on Claude's free plan",
    },
    reads: ["what-vibe-coding-is", "reviewing-code-you-did-not-write"],
    walkthrough: "add-a-database-with-supabase",
    next: {
      slug: "marketing-growth-stack",
      title: "Built it? Get it seen",
      body: "Landing pages, copy and search help for the weeks after launch.",
    },
  },

  "terminal-coding-agents": {
    level: "intermediate",
    finish: "A reviewed pull request",
    bestFor: "Work in existing repos",
    livesIn: "Your own git repo",
    steps: {
      title: "Plan, edit, open the pull request",
      body: "You need one agent, not five. Start with Claude Code and swap in another from the list below if it suits you better.",
      tools: [
        {
          slug: "claude",
          label: "Think it through",
          role: "Work out the approach and the edge cases in a chat, before anything edits your files.",
        },
        {
          slug: "claude-code",
          label: "Make the change",
          role: "Hand over the agreed plan. It edits across files, runs your tests and fixes what it broke.",
        },
        {
          slug: "github-mcp-server",
          label: "Send it for review",
          role: "Lets the agent read the issue, open the pull request and find out why a check failed.",
        },
      ],
    },
    checklist: {
      title: "Your first agent-made pull request",
      items: [
        {
          label: "Start on a new branch",
          note: "If it goes wrong, delete the branch and move on.",
        },
        {
          label: "Tell the agent how to run the tests",
          note: "Put the command in its instructions file, not in the chat.",
        },
        {
          label: "Give it one small, real issue",
          note: "Something you could review in ten minutes.",
        },
        {
          label: "Read the whole diff before you merge",
          note: "You are the author now, whoever typed it.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your agent first",
      text: `Read this repository and help me make one small change safely. Do not edit anything yet.

1. Ask me what I want changed and how I will know it works.
2. Show me the files involved and how they connect.
3. Propose a plan of no more than five steps, with the riskiest one marked.

Once I agree, work on a new branch. Run the existing tests after each step. If one fails, fix the cause and not the test. Finish with a summary I can use as the pull request description.`,
      note: "Works in any terminal agent",
    },
    reads: ["coding-clis-explained", "several-coding-clis"],
    next: {
      slug: "mcp-context-powerups",
      title: "Give your agent more to work with",
      body: "Connect a browser, a database and your issue tracker to the agent you just set up.",
    },
  },

  "marketing-growth-stack": {
    level: "beginner",
    finish: "A page that explains and sells",
    bestFor: "Launching something you built",
    livesIn: "Framer, plus your own files",
    steps: {
      title: "Structure first, then words, then reach",
      body: "A page works when its order makes sense and its words are specific. Get those right before you spend time on visuals.",
      tools: [
        {
          slug: "relume",
          label: "Plan the page",
          role: "Turn a short brief into a sitemap and wireframes, so you argue about order before design.",
        },
        {
          slug: "copywriting",
          label: "Write the words",
          role: "A skill for your agent that drafts and tightens headlines, sections and calls to action.",
        },
        {
          slug: "framer",
          label: "Publish",
          role: "Design the page visually and put it live, with hosting and a CMS included.",
        },
        {
          slug: "seo-audit",
          label: "Get found",
          role: "A skill that checks the live page for the technical and on-page problems that keep it out of search.",
        },
      ],
    },
    checklist: {
      title: "Ready to send people to",
      items: [
        {
          label: "Say what it does in one sentence",
          note: "Lead with what the customer gets, not how it works.",
        },
        {
          label: "Give the page one main action",
          note: "If everything is a button, nothing is.",
        },
        {
          label: "Add a file at /llms.txt",
          note: "It gives AI assistants a clean map of your site.",
        },
        {
          label: "Read the page on your phone",
          note: "Check the form works and the first screen makes sense.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your AI tool first",
      text: `Help me write a landing page for something I have built. Be specific and avoid hype.

1. Ask me what it does, who it is for, what they use today, and what proof I have.
2. Write five headlines that say what the customer gets. Tell me which one you would pick and why.
3. Outline the page section by section, with the question each section answers.
4. Draft the copy. Mark anything you had to assume, and do not invent numbers, quotes or customers.`,
      note: "Works in any AI assistant",
    },
    reads: ["what-an-agent-skill-is", "installing-skills-safely"],
    walkthrough: "build-an-agency-website",
    next: {
      slug: "visual-launch-studio",
      title: "Now make the visuals",
      body: "Images, voiceover, motion and a demo video to go with the page.",
    },
  },

  "open-source-indie-kit": {
    level: "intermediate",
    finish: "A stack you can fork",
    bestFor: "Avoiding lock-in",
    livesIn: "Your repo and servers",
    steps: {
      title: "Every layer open to inspection",
      body: "Scaffold the app, bring an agent that works with any provider, and add search you can run yourself.",
      tools: [
        {
          slug: "create-t3-app",
          label: "Scaffold",
          role: "Start with a typed Next.js project already wired together, and spend the first afternoon on your feature.",
        },
        {
          slug: "shadcn-ui",
          label: "Build the interface",
          role: "Components are copied into your repo, so there is no library version to wait on.",
        },
        {
          slug: "opencode",
          label: "Bring an agent",
          role: "Runs in your terminal with the model provider you choose, and you can switch later.",
        },
        {
          slug: "typesense",
          label: "Add search",
          role: "Fast search that forgives typos, on your own server. Add it when database search stops being enough.",
        },
      ],
    },
    checklist: {
      title: "Open source, checked properly",
      items: [
        {
          label: "Read the license of each piece",
          note: "Open source covers many licenses, and they ask different things of you.",
        },
        {
          label: "Budget for the model",
          note: "The agent is free. The AI provider behind it usually is not.",
        },
        {
          label: "Read a skill before you install it",
          note: "It is instructions your agent will follow, sometimes with scripts.",
        },
        {
          label: "Try running it all from a fresh clone",
          note: "If that works, you could move hosts tomorrow.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your agent first",
      text: `Look at this project and tell me how dependent it is on any one company. Do not change anything yet.

1. List every outside service and package it relies on, with the license where you can find it.
2. For each service, say what would break if it closed or doubled its price.
3. Suggest open-source replacements only where the swap is worth the effort, and be honest about what I would have to run myself.
4. Rank the changes by how much risk they remove for the work involved.`,
      note: "Works in any coding agent",
    },
    reads: ["installing-skills-safely", "writing-skills"],
    next: {
      slug: "terminal-coding-agents",
      title: "Go deeper on terminal agents",
      body: "Compare the open-source agents with the paid one, and learn to run them side by side.",
    },
  },

  "mcp-context-powerups": {
    level: "intermediate",
    finish: "An agent that looks things up",
    bestFor: "Less copy and paste",
    livesIn: "Your agent's settings",
    steps: {
      title: "Add one connection at a time",
      body: "Every server you add takes up some of the agent's attention. Start with the thing you paste in most often.",
      tools: [
        {
          slug: "github-mcp-server",
          label: "Your code history",
          role: "The agent reads the issue, opens the pull request and finds out why a check failed.",
        },
        {
          slug: "supabase-mcp-server",
          label: "Your data",
          role: "It sees your real tables and logs instead of guessing. Point it at a development project, not the live one.",
        },
        {
          slug: "playwright-mcp",
          label: "Your browser",
          role: "It opens the page, clicks through it and tells you what happened.",
        },
        {
          slug: "firecrawl-mcp",
          label: "The web",
          role: "It reads current documentation as clean text, which beats relying on what the model remembers.",
        },
      ],
    },
    checklist: {
      title: "Connect your first server",
      items: [
        {
          label: "Name what you paste in most often",
          note: "Errors, tickets or table definitions. Connect that first.",
        },
        {
          label: "Give it read-only access to begin with",
          note: "Allow writes later, once you trust how it behaves.",
        },
        {
          label: "Ask a question only the server can answer",
          note: "That tells you it is connected and being used.",
        },
        {
          label: "Remove the servers you stopped using",
          note: "They cost attention even when idle.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your agent first",
      text: `Help me decide which MCP servers are worth connecting to this project. Do not install anything yet.

1. List the MCP servers you can already see and what each one lets you do.
2. Ask me what I copy and paste into our chats most often.
3. Recommend one server to add first, and say what access it needs and the worst it could do with it.
4. Tell me how to limit it to read-only or to a test project.

After I set it up, run one harmless check to prove that it works.`,
      note: "Works in any agent that supports MCP",
    },
    reads: ["mcp-servers-explained", "supabase-mcp-guide"],
    next: {
      slug: "starter-set-expert",
      title: "Ready to build your own agent?",
      body: "The expert starter set moves from connecting tools to writing the agent that uses them.",
    },
  },

  "visual-launch-studio": {
    level: "beginner",
    finish: "Images, motion and a demo",
    bestFor: "Launch day visuals",
    livesIn: "Files you can download",
    steps: {
      title: "Make the assets, then the video",
      body: "Settle the look with still images first. They are quicker to change than a video.",
      tools: [
        {
          slug: "digup-ai",
          label: "Explore the look",
          role: "Try images, voiceover and short clips in one place until you find a style worth keeping.",
        },
        {
          slug: "unicorn-studio",
          label: "Add motion",
          role: "Build an animated background or hero graphic and embed it in your page with a small script.",
        },
        {
          slug: "product-launch-video",
          label: "Tell the story",
          role: "Give your agent a product link or a script and it puts together the launch video.",
        },
      ],
    },
    checklist: {
      title: "Everything for launch day",
      items: [
        {
          label: "Collect a few references you like",
          note: "Note what you like about each: colour, pace or type.",
        },
        {
          label: "Write the script before the video",
          note: "One problem, one result, one next step.",
        },
        {
          label: "Check you can use it commercially",
          note: "Read the plan's terms before you publish what it made.",
        },
        {
          label: "Watch it once with the sound off",
          note: "Many people will. Add captions if it does not make sense.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your AI tool first",
      text: `Help me plan the visuals for a product launch. I want a small set that looks like it belongs together.

1. Ask me what the product does, who it is for, and where I will be posting.
2. Suggest two visual directions that are clearly different. Describe the colour, type and motion of each.
3. Once I choose, write a script for a demo video under a minute long: what is on screen, what is said, and the result in the first few seconds.
4. List every asset I need, with the size for each place it will be posted.`,
      note: "Works in any AI assistant",
    },
    reads: ["what-an-agent-skill-is", "installing-skills-safely"],
    next: {
      slug: "marketing-growth-stack",
      title: "Give the visuals a page to live on",
      body: "Structure, copy and search help for the page people land on.",
    },
  },

  "ui-design-engineering": {
    level: "intermediate",
    finish: "An interface with a point of view",
    bestFor: "Apps that look generic",
    livesIn: "Your own React code",
    steps: {
      title: "Sketch fast, then make it yours",
      body: "AI tools share a default look. Use them to get moving, then give the agent a direction and components it can edit.",
      tools: [
        {
          slug: "v0",
          label: "Sketch",
          role: "Describe a screen and get a working version quickly. Treat it as a draft to react to.",
        },
        {
          slug: "shadcn-ui",
          label: "Set the parts",
          role: "Bring the components into your repo and change the colours, spacing and corners in one place.",
        },
        {
          slug: "taste-skill",
          label: "Push the design",
          role: "Steers your agent to commit to one visual direction instead of the usual safe one.",
        },
      ],
    },
    checklist: {
      title: "Away from the default look",
      items: [
        {
          label: "Choose a direction in a sentence",
          note: "Something you could disagree with, not just clean and modern.",
        },
        {
          label: "Set colour, type and spacing first",
          note: "Change the shared values, not each screen.",
        },
        {
          label: "Design the empty and error states",
          note: "They are the first things a new user sees.",
        },
        {
          label: "Check it on a phone and by keyboard",
          note: "Tab through the page and make sure you can see where you are.",
        },
      ],
    },
    prompt: {
      title: "Paste this into your agent first",
      text: `Look at the interface in this project and help me give it a clear visual direction. Do not change anything yet.

1. Tell me honestly which parts look like a default template.
2. Ask me who uses it, how it should feel, and one product whose design I admire.
3. Suggest two directions that are clearly different, each with colours, type, spacing and corner style.
4. Once I choose, update the shared design values first, then one screen, and stop so I can look at it.

Keep text readable, keep focus outlines visible, and check it at phone width.`,
      note: "Works in any coding agent",
    },
    reads: ["what-an-agent-skill-is", "prompts-for-better-code"],
    next: {
      slug: "visual-launch-studio",
      title: "Take the look beyond the app",
      body: "Images, motion and video that match what you just designed.",
    },
  },
};
