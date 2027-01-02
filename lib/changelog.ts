/*
 * Alias-free and dependency-free so it runs under plain `node --test`, for
 * the same reason lib/theme.ts and lib/nav.ts are.
 */

export type ChangelogEntry = {
  /** ISO date, YYYY-MM-DD. What shipped that day, not what was written. */
  date: string;
  title: string;
  /** One or two sentences a visitor would understand. No issue IDs. */
  body: string;
  kind: ChangelogKind;
  /**
   * A capability, not a change: a new section, a new category, something a
   * reader can go and use. Only these reach the What's new stream (VIB-234).
   *
   * Set by hand, because it cannot be derived. `kind` says whether something
   * was added, improved or fixed — a different axis entirely. "Desktop Apps"
   * and "Qoder, in IDEs" are both `added`, and only the first is a feature;
   * "Browse tools by category" is `improved` and arguably is one. No rule
   * separates them, so the person writing the entry decides.
   *
   * Most entries are not features, and that is the expected ratio: catalogue
   * additions and content announcements already reach the stream as their own
   * cards, and a bug fix is not news a visitor wants in a list of what is new.
   */
  feature?: true;
};

export const CHANGELOG_KINDS = ["added", "improved", "fixed"] as const;
export type ChangelogKind = (typeof CHANGELOG_KINDS)[number];

export const CHANGELOG_KIND_LABELS: Record<ChangelogKind, string> = {
  added: "Added",
  improved: "Improved",
  fixed: "Fixed",
};

/**
 * What has actually shipped, newest first (VIB-104).
 *
 * A repo constant rather than a table, deliberately. A changelog records
 * changes to the software, which happen in pull requests — so the honest
 * place to write the entry is the pull request that causes it, by the person
 * causing it. A database-backed one would need somebody to remember to go
 * and write the row afterwards, which is how changelogs die.
 *
 * The trade-off, stated plainly: Ali cannot add an entry without a developer.
 * If that becomes the wrong shape, this moves to a table and an admin screen
 * the way testimonials did (VIB-102) — the page below does not care where
 * the entries come from.
 *
 * **Every entry must correspond to something that really shipped.** These are
 * drawn from the merge history, not from plans. Dates are merge dates.
 */
export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    date: "2027-01-01",
    kind: "improved",
    title: "Blog posts say what kind they are",
    body: "Posts on the blog are now labelled as a release note, blog post, changelog or community post, so you can tell at a glance what you are about to read.",
  },
  {
    date: "2027-01-01",
    kind: "improved",
    title: "Room for more in collections",
    body: "A collection's page can now open with a cover picture and carry a full written guide on how its tools fit together.",
  },
  {
    date: "2027-01-01",
    kind: "improved",
    title: "Submitted tools go into a review queue",
    body: "A tool you send with Submit a tool is now saved and checked before it is listed. If we need to know more, we email you at the address you gave.",
  },
  {
    date: "2027-01-01",
    kind: "added",
    feature: true,
    title: "Submit a skill",
    body: "Made or found a good agent skill? Send it to us from the Skills page, with a live preview of its card as you type. We check the permissions it asks for before listing it.",
  },
  {
    date: "2026-12-31",
    kind: "improved",
    title: "What we list, stated on the Submit a tool form",
    body: "The form and the contact page now say which tools we add: ones that help you build, ship or maintain apps with AI, and that you can try without a sales call.",
  },
  {
    date: "2026-12-30",
    kind: "improved",
    title: "Cover pictures and richer formatting in articles",
    body: "Articles, guides and announcements can now open with a cover picture and include tables, callouts, video and live demos.",
  },
  {
    date: "2026-12-30",
    kind: "improved",
    title: "Longer write-ups for Claude Code, Supabase and Grok Build",
    body: "These three tool pages now explain who each tool suits, what it really costs and what to watch out for, including what we found using them ourselves.",
  },
  {
    date: "2026-12-30",
    kind: "fixed",
    title: "Impeccable's Pro plan added to its page",
    body: "The Impeccable listing now says what is free and what the optional $20 a month Pro plan adds.",
  },
  {
    date: "2026-12-30",
    kind: "fixed",
    title: "Three more listings brought up to date",
    body: "UI/UX Pro Max's paid version is paused, DigUp AI now names its company, and Firebase Hosting lists its current plan limits and database names.",
  },
  {
    date: "2026-12-30",
    kind: "fixed",
    title: "Seven more listings brought up to date",
    body: "New prices, plan limits, platforms and data details for Qwen Chat, Google Antigravity, Sixth, OpenCode, VS Code and the ChatGPT and Claude desktop apps.",
  },
  {
    date: "2026-12-30",
    kind: "improved",
    title: "Jules removed from Agents",
    body: "Google closed its Jules coding agent on 31 December 2026, so we have taken the listing down. Google points people to Antigravity instead, and the old Jules page now leads there.",
  },
  {
    date: "2026-12-30",
    kind: "fixed",
    title: "Rork, v0 and Qwen Studio listings brought up to date",
    body: "Rork's free plan is now for design only and its new apps use Swift and Kotlin, v0's free credit is given once instead of monthly, and Qwen Studio stores your data in Singapore and has paid plans.",
  },
  {
    date: "2026-12-30",
    kind: "fixed",
    title: "Qoder, Verboo Code and Aider listings brought up to date",
    body: "Qoder has a cheaper Lite plan and has retired Quest mode from its editor, Verboo Code has new prices and limits, and Aider's page now says how long it has been since its last release.",
  },
  {
    date: "2026-12-29",
    kind: "fixed",
    title: "Cursor, Replit and Grok listings brought up to date",
    body: "Cursor is now called Grok Build and shares new plans with the Grok chat app, and Replit has closed its free plan to new users. Their listings and comparison pages now say so.",
  },
  {
    date: "2026-12-29",
    kind: "improved",
    title: "Fuller guides in Learn",
    body: "The short pieces on Git, prompts, first setup, context, code review, row level security and installing skills are now full guides with examples and prompts to copy. Two short skill pieces moved into the longer skill guides.",
  },
  {
    date: "2026-12-29",
    kind: "improved",
    title: "Shorter SKILL.md previews",
    body: "A skill page now quotes the start of its SKILL.md and links to the full file on GitHub, so the install steps, permissions and security checks are easier to find.",
  },
  {
    date: "2026-12-29",
    kind: "improved",
    title: "Affiliate links are labelled in the listings",
    body: "If we may earn a commission from a tool, an Affiliate label now sits by its Visit button in the tools and skills listings and in the quick view. It never affects whether or how a tool is listed.",
  },
  {
    date: "2026-12-28",
    kind: "added",
    title: "An About page",
    body: "See how a tool gets listed, how the site makes money and what you can expect from every page. It is linked from the footer.",
  },
  {
    date: "2026-12-28",
    kind: "added",
    title: "A contact page",
    body: "Ask a question, report a mistake, share an idea or suggest a tool from one page, with quick answers to common questions. It replaces the Send feedback page, and you can still leave your email off when you don't need a reply.",
  },
  {
    date: "2026-12-28",
    kind: "fixed",
    title: "Compare updates when you change tools",
    body: "Adding, swapping or removing a tool on the Compare page changed the link but not the comparison. The new tools now show up straight away, and you keep your place on the page.",
  },
  {
    date: "2026-12-28",
    kind: "added",
    title: "A media library behind the scenes",
    body: "Pictures for guides and tool pages now have one home in the staff area, where each one is compressed on upload and checked for a description that screen readers can use.",
  },
  {
    date: "2026-12-28",
    kind: "improved",
    title: "Skills you can read before you install",
    body: "Search the skills directory by task, name or agent. Each skill page now shows its instructions in plain text, the tools it asks for and what independent security scanners found, next to an install command for the agent you use.",
  },
  {
    date: "2026-12-26",
    kind: "improved",
    title: "Tool pages, guides and listings load faster",
    body: "Tool pages, guides, blog posts, Skills, Compare, tags and collections are now served ready-made instead of being built for each visit. Your saved items, likes and the comment box fill in a moment after the page appears.",
  },
  {
    date: "2026-12-25",
    kind: "improved",
    title: "Collections that show you how to use them",
    body: "Open any collection to see which tool to start with and what each one is for. Every stack now has a checklist that remembers your ticks, a starter prompt to copy, short reads to go with it and a suggestion for where to go next.",
  },
  {
    date: "2026-12-25",
    kind: "improved",
    title: "A new homepage",
    body: "Copy the first prompt of any walkthrough straight from the top of the page, filter the directory by what you need, and see where to start based on where you are now. The header and footer are simpler too, and Compare is in the main menu.",
  },
  {
    date: "2026-12-25",
    kind: "fixed",
    title: "Filing bookmarks into folders fits the card",
    body: "On your bookmarks page, the Move button no longer sticks out of the card, and the folder box has a row to itself.",
  },
  {
    date: "2026-12-25",
    kind: "fixed",
    title: "The signed-in header fits on phones",
    body: "On a phone, the header no longer runs off the right edge of the screen when you are signed in. Search is now an icon that opens the search page.",
  },
  {
    date: "2026-12-25",
    kind: "improved",
    title: "A Learn page you can search and filter instantly",
    body: "Search every guide, cheatsheet and course from the top of Learn, and narrow them by format, topic and level without a page reload. Each card now says in one line what you will get from it, how long it takes and who it is for.",
  },
  {
    date: "2026-12-24",
    kind: "improved",
    title: "More collections, easier to browse",
    body: "Seven new stacks join the originals, from a solo SaaS launch kit to MCP servers. Filter by category or search by tool name, see what is inside each stack before you open it, compare its tools side by side, and save the ones you want to keep.",
  },
  {
    date: "2026-12-23",
    kind: "added",
    title: "GitHub stars in comparisons",
    body: "Comparing open-source tools now shows each one's GitHub star count, fetched live.",
  },
  {
    date: "2026-12-23",
    kind: "improved",
    title: "Guides that are easier to find your way around",
    body: "Every guide now keeps its contents beside the text, with a list of the prompts, diagrams and install steps inside it. Save and copy link sit at the top, and related guides at the end show how long each one takes to read.",
  },
  {
    date: "2026-12-23",
    kind: "improved",
    title: "A clearer tool comparison",
    body: "Comparisons now group every fact under pricing, capabilities, developer experience and background, with a card for each tool on phones. A shared link also keeps your highlighted and differences-only view.",
  },
  {
    date: "2026-12-23",
    kind: "improved",
    title: "Simpler filters on the tools directory",
    body: "Switch between Category and Use case, then pick from one menu that shows how many tools each has. Prefer to see every option at once? Open the gear on the filter bar and choose Visible chips.",
  },
  {
    date: "2026-12-22",
    kind: "improved",
    title: "A clearer walkthrough page",
    body: "Walkthroughs now show every step as a card you can jump to, keep each step's checklist beside the instructions, and put each prompt and its follow-up in one place.",
  },
  {
    date: "2026-12-21",
    kind: "improved",
    title: "Saved tools, quick view and several tags at once",
    body: "The Saved button beside the directory search shows only the tools you have bookmarked. Click a tool card for a quick look at its details, tags and pricing without leaving the list, and pick several tags to see tools that have all of them.",
  },
  {
    date: "2026-12-17",
    kind: "added",
    title: "Compare up to four tools",
    body: "Tap the compare button on any tool card in the directory, then Compare now to see your picks side by side. Pin a top pick, hide the rows you do not need, show only the differences, and copy or share the table. Tool pages are reorganised into tabs, with the key facts up top.",
  },
  {
    date: "2026-12-15",
    kind: "improved",
    title: "A cleaner tools directory",
    body: "Pick a category from the strip at the top, filter by price and tags from one toolbar, and see each tool's price right under its name. Press / to jump to the search box.",
  },
  {
    date: "2026-12-15",
    kind: "added",
    title: "Browse tools by use case",
    body: "The tools directory has a new Use case filter. Pick Marketing & Growth, Design & UX, Agent Workflows or one of 11 others to see only the skills, MCP servers and tools made for that job.",
    feature: true,
  },
  {
    date: "2026-12-15",
    kind: "improved",
    title: "Search finds what is inside a guide",
    body: "Search used to read only a guide's title and its one-paragraph summary, so a section about context windows or read-only mode was invisible unless the title happened to say so. It now reads the whole guide: every heading, paragraph, prompt and command.",
  },
  {
    date: "2026-12-13",
    kind: "improved",
    title: "Ads, and an updated privacy policy",
    body: "The site now shows ads from Google AdSense, which keeps it free. The blog and tool pages carry a few clearly labelled ad spaces. The privacy policy explains the cookies Google uses and how to turn off personalised ads.",
  },
  {
    date: "2026-10-14",
    kind: "added",
    title: "A Complete depth for the agency walkthrough",
    body: "Build an agency website has a third depth. Complete adds a Research step at the start, for comparing competitors and talking to past clients, and a Review step before launch, for legal pages, measurement, an accessibility pass and a final proofread.",
  },
  {
    date: "2026-10-14",
    kind: "added",
    title: "The agency walkthrough for teams",
    body: "Build an agency website now asks whether you are working alone or with a team. Choosing a team adds who decides and who supplies what, a prompt that turns missing information into a ready-to-send message for each person, another that merges everyone's comments into one list, and a sign-off before each stage is built on.",
  },
  {
    date: "2026-10-13",
    kind: "added",
    title: "A shorter way through the agency walkthrough",
    body: "Build an agency website now asks how thorough you want to be. Basic is six steps instead of eight and ends in a four-page site, with the AI filling in more for you; Standard is the full build as before. You can switch at any step.",
    feature: true,
  },
  {
    date: "2026-10-12",
    kind: "improved",
    title: "Walkthroughs say what to do after the AI answers",
    body: "Each step that ends in a saved file now explains what to keep from the AI's reply, how to handle the extra suggestions it makes, and when to move on, with three short follow-up prompts for closing gaps without getting pulled into a long conversation.",
  },
  {
    date: "2026-10-12",
    kind: "added",
    title: "See any walkthrough prompt filled in",
    body: "Every blank in a walkthrough prompt now explains itself: hover it for a tip, or open the filled-in example to see the whole prompt completed, with a few different answers to choose between for each blank.",
    feature: true,
  },
  {
    date: "2026-10-12",
    kind: "improved",
    title: "New walkthroughs are easier to notice",
    body: "A walkthrough that has just been published now carries a New label in the sidebar and on the Walkthroughs page, and appears in What's new alongside new tools and guides.",
  },
  {
    date: "2026-10-10",
    kind: "improved",
    title: "Site colours can change without a release",
    body: "The page background, card and primary colours are now set from the staff settings screen, for light and dark mode separately, so the look of the site can be adjusted straight away. Every change is kept in a history and can be restored.",
  },
  {
    date: "2026-10-10",
    kind: "added",
    title: "More app builders, design tools and coding agents",
    body: "A batch of new entries across the directory. App builders gain Softgen, Atoms, Hercules, Adalo, Aura and others; Tools gains UX Pilot, MagicPath, Unicorn Studio, CodeRabbit and Gemini Notebook, which is the new name for NotebookLM; and Kombai, Command Code and bb join the coding tools.",
  },
  {
    date: "2026-10-04",
    kind: "added",
    title: "Send feedback",
    body: "There is now a page for telling us what to change, add or fix. No account needed, and you can leave your email off if you would rather not hear back.",
  },
  {
    date: "2026-10-04",
    kind: "added",
    title: "Guides and articles credit who worked on them",
    body: "Pieces that someone else helped shape, draft or edit now say so under the headline, rather than crediting one name for everything on the site.",
  },
  {
    date: "2026-10-03",
    kind: "added",
    title: "Announcements can be taken back",
    body: "When a tool or a guide is announced as updated in What's new, that announcement can now be withdrawn from the editor, so a note that was wrong or badly worded does not have to stay on the list. Until now only a developer could remove one.",
  },
  {
    date: "2026-10-03",
    kind: "fixed",
    title: "Menus close when you click away",
    body: "The Browse menu, the filters and the account menu stayed open until you clicked the same button again, and several could sit open at once. They now close when you click anywhere else or press Escape, and opening one closes the others.",
  },
  {
    date: "2026-10-03",
    kind: "added",
    title: "What's new",
    feature: true,
    body: "Everything recently added to the site, and everything meaningfully updated, now has one place to see it: a section on the homepage, a tab when you are signed in, and the full list at /new. Tools, guides, collections and shipped changes, newest first.",
  },
  {
    date: "2026-10-02",
    kind: "added",
    title: "Global or project: where your AI tool looks for its config",
    body: "Every tool asks the same question when you install something into it, in different words: just you or the whole team, this project or all of them. One guide answering it properly, with the real file paths for each tool, so the rest of our guides can stop re-explaining it.",
  },
  {
    date: "2026-10-02",
    kind: "added",
    title: "Two guides on MCP servers",
    body: "What a server actually does and when one is worth adding, including the context cost nobody mentions. Plus a harder one on running servers you don’t fully trust: what a server can reach, and why a read-only server is still a way in when it returns text other people wrote.",
  },
  {
    date: "2026-10-02",
    kind: "added",
    title: "Two guides on skills",
    body: "The difference between a skill and an MCP server, which is the thing most people get wrong first: a server gives your tool new abilities, a skill gives it new habits. Then a guide on writing one that actually fires, because a skill your tool ignores produces no error at all.",
  },
  {
    date: "2026-10-02",
    kind: "added",
    title: "Two guides on coding CLIs",
    body: "Why a terminal agent is a different kind of thing from a chat window, and what to do once you have three of them on one machine: four instruction files that disagree, four sign-ins you forgot about, and no idea which tool a repo was set up for.",
  },
  {
    date: "2026-10-01",
    kind: "added",
    title: "AGENTS.md and llms.txt",
    body: "Two more of the plain files agents read. AGENTS.md goes in your repo and tells a coding agent how to build, test and style your project. llms.txt goes on your site and gives agents a clean map of your docs instead of HTML to scrape.",
  },
  {
    date: "2026-10-01",
    kind: "added",
    title: "DESIGN.md, and where to get one",
    body: "Google’s open format for telling a coding agent what your app should look like: one file in your repo, with your colours, type and spacing in it. Added alongside Google Stitch, which generates one from a description, and two community libraries of ready-made files.",
  },
  {
    date: "2026-10-01",
    kind: "added",
    title: "Qoder, in IDEs",
    body: "Alibaba’s agentic IDE. It builds a wiki of your codebase and keeps it between sessions, and its Quest mode takes a described feature and writes it across files on its own. Runs on Qwen, DeepSeek, Kimi and GLM rather than Claude or GPT.",
  },
  {
    date: "2026-09-26",
    kind: "added",
    title: "The GitHub Copilot app",
    body: "GitHub’s desktop app is now in Desktop Apps. It runs GitHub’s own cloud agent, Claude Code and Codex against the same repository, in one window, on Mac, Windows and Linux.",
  },
  {
    date: "2026-09-26",
    kind: "improved",
    title: "Model cards say what each model is for",
    body: "Every model family now shows whether it is built for coding and what you can feed it: images, video or audio. Before this, the families added last week showed only their price.",
  },
  {
    date: "2026-09-25",
    kind: "added",
    title: "Fourteen more model families",
    body: "Models now covers Qwen, DeepSeek, Kimi, Grok, GLM, Llama, Gemma, Nemotron, MiniMax, MiMo, Ling, Hy, Voxtral and one anonymous model on free trial. Each page lists that family’s models with live prices and context sizes, and says whether you can run it yourself.",
  },
  {
    date: "2026-09-24",
    kind: "added",
    title: "Jev, in Models",
    body: "A new kind of model from TypeSafe AI: instead of writing an answer, it picks one of the answers you defined and tells you how confident it is. Useful if your app has to make the same small decision over and over. It does not write prose or code.",
  },
  {
    date: "2026-09-23",
    kind: "added",
    title: "Comments, and a way to say thanks",
    feature: true,
    body: "Every guide, article and walkthrough now has a discussion under it: sign in to comment, reply once, and appreciate a piece or someone else’s comment. Counts show in the header and on the bar at the bottom of the page.",
  },
  {
    date: "2026-09-23",
    kind: "improved",
    title: "Guides and articles are easier to read",
    body: "Bigger type with more room between the lines, a size control if you want it bigger or smaller still, an “On this page” rail that follows where you are, share buttons, reading time and view counts on every card, and a back-to-top button on long pages.",
  },
  {
    date: "2026-09-23",
    kind: "added",
    title: "Guides you can follow along with",
    body: "Guides can now include commands you can copy, tabs for your own setup, and what to expect when a command works. The first one covers Playwright MCP.",
  },
  {
    date: "2026-09-22",
    kind: "added",
    title: "Desktop Apps",
    feature: true,
    body: "A new category for AI you install rather than open in a tab: Claude, ChatGPT, Qwen Studio, Kimi Work and Antigravity 2.0. These can reach your files, your screen and your terminal, which is the reason to install one, and each entry says exactly what it can touch.",
  },
  {
    date: "2026-09-21",
    kind: "added",
    title: "Extensions for your editor",
    feature: true,
    body: "The directory now covers what goes inside VS Code and Cursor, not just the editors themselves: AI agents like Cline and Copilot Chat, and the everyday helpers that make AI code readable — ESLint, Prettier, Error Lens, GitLens, Live Server and more. Every editor page lists what you can install in it.",
  },
  {
    date: "2026-09-21",
    kind: "added",
    title: "New and Popular on tool cards",
    body: "Cards in the directory can now carry a New or Popular badge, so the things worth looking at first stand out in a long grid.",
  },
  {
    date: "2026-09-21",
    kind: "added",
    title: "Nine more AI chats in the directory",
    body: "Chats no longer stops at Claude.ai and ChatGPT. Gemini, Grok, Microsoft Copilot, DeepSeek, Qwen Chat, Z.ai, Le Chat, Perplexity and Kimi each have a page with what the free plan covers, what the paid one costs and where your data goes.",
  },
  {
    date: "2026-09-18",
    kind: "added",
    title: "Side-by-side comparisons",
    feature: true,
    body: "New comparison pages put two tools next to each other, with their pricing, platforms and key facts in one table and a straight answer on which to pick. Start with Claude vs GPT, Cursor vs Devin Desktop and Lovable vs Replit.",
  },
  {
    date: "2026-09-18",
    kind: "improved",
    title: "Easier to find in search and AI assistants",
    body: "Tool, guide and walkthrough pages now describe themselves to search engines and AI assistants, and the site publishes an llms.txt map of everything worth reading.",
  },
  {
    date: "2026-09-18",
    kind: "added",
    title: "Explainers and Editor's picks on every category",
    body: "Every tools category now opens with a plain-English explainer of what it is and which kind you need. Once you know it, hide it with one click, and bring it back any time. Each category also starts with a short row of the tools we would pick first.",
  },
  {
    date: "2026-09-18",
    kind: "improved",
    title: "A faster, more personal home feed",
    body: "For you, Top and Latest no longer show the same items. For you now leans on what you have saved and read, and puts things you have not opened yet first. The home page and the skills hub also load much faster.",
  },
  {
    date: "2026-09-18",
    kind: "added",
    title: "Profile photos and your name",
    body: "Upload a profile photo in Settings and it shows in the header and on your account page. You can also set the name we call you, separately from your public username. Only you can see your name.",
  },
  {
    date: "2026-09-18",
    kind: "improved",
    title: "Browse tools by category",
    body: "The tools page now opens with a row for each category, grouped into Build, AI, Extend, Start from and Ship, with a link to see everything in it. Tags are sorted by how many tools use them, and the rest sit behind a More button.",
  },
  {
    date: "2026-09-18",
    kind: "improved",
    title: "A tidier colour mode switch",
    body: "Light, Dark and System now sit in one compact switch. Hover an icon to see its name, and the mode you picked stays clearly highlighted. The dropdowns in Settings also have more room around their arrows.",
  },
  {
    date: "2026-09-18",
    kind: "improved",
    title: "A slimmer sidebar",
    body: "The sidebar is now a row of icons that opens out when you hover it. Pick Expanded, Collapsed or Expand on hover from the button at its foot, and fold away the sections you do not use. The directory is grouped into Build, AI, Extend, Start from and Ship.",
  },
  {
    date: "2026-09-18",
    kind: "fixed",
    title: "Home page no longer hangs",
    body: "When a service we pull skill stats from was slow, the home page could fail to load at all. Now it loads anyway and skips the numbers it could not get.",
  },
  {
    date: "2026-09-17",
    kind: "improved",
    title: "Link previews",
    body: "Links to Viberation shared on X, LinkedIn or Slack now show a proper preview card instead of plain text.",
  },
  {
    date: "2026-09-17",
    kind: "improved",
    title: "Easier to find in search",
    body: "The site now tells search engines which pages exist and which to skip, so tools, guides and walkthroughs can turn up in search results.",
  },
  {
    date: "2026-09-16",
    kind: "added",
    title: "Add a database with Supabase",
    body: "A new beginner walkthrough for projects that need to save things. You build a guestbook: create a free Supabase project, make a table with the security rules switched on, show and add notes from a Next.js page, then put it live on Vercel, Netlify or Cloudflare.",
  },
  {
    date: "2026-09-16",
    kind: "improved",
    title: "Ship your first web project, from a blank computer",
    body: "The walkthrough now starts with setting up your computer: opening a terminal, installing Node.js and Git, and where to keep your projects, with steps for Windows, Mac or Linux. A new GitHub step walks through your first push, and Deploy lets you pick Vercel, Netlify or Cloudflare.",
  },
  {
    date: "2026-09-16",
    kind: "added",
    title: "Terminals category",
    feature: true,
    body: "A new directory category for the window you type commands in. It explains terminal and shell in plain words, shows how to open the one already on your computer, and lists Windows Terminal, PowerShell, Git Bash, WSL, the Mac Terminal, iTerm2, Ptyxis, Konsole, Warp, Wave, Ghostty, WezTerm, Kitty, Alacritty and Tabby.",
  },
  {
    date: "2026-09-16",
    kind: "improved",
    title: "Pick a prompt, then open your AI tool",
    body: "Every step of Ship your first web project now has plainer wording, example ideas, and three prompts to choose from. One click copies the prompt and opens Claude, ChatGPT or another AI tool, with ChatGPT and Grok filled in for you, or opens Cursor, VS Code or Antigravity if they are installed.",
  },
  {
    date: "2026-09-16",
    kind: "improved",
    title: "Clearer tool cards everywhere",
    body: "Cards for models, chat apps, frameworks, templates, workflow tools, utilities and everyday tools now lead with what matters: whether a coding agent comes included, if you can self-host it, or if a skills site checks skills for risks.",
  },
  {
    date: "2026-09-16",
    kind: "improved",
    title: "Key info on every tool page",
    body: "Models, chat apps, frameworks, templates, workflow tools, utilities and everyday tools now show Key info too: free plans, starting prices, what they work with and what each one is good for.",
  },
  {
    date: "2026-09-16",
    kind: "added",
    title: "Welcome emails",
    body: "New members get a short series of emails after joining: where to start, tools picked for what they want to build, how to save tools, and a check-in they can reply to. Each one has an unsubscribe link.",
  },
  {
    date: "2026-09-16",
    kind: "improved",
    title: "Proper confirmation and reset emails",
    body: "The emails that confirm a new account and reset a password now carry the Viberation look, a clear button and a backup link if the button does not work.",
  },
  {
    date: "2026-09-15",
    kind: "fixed",
    title: "Tighter profile privacy",
    body: "We tightened which profile details can be read and changed, so your account information stays private to you.",
  },
  {
    date: "2026-09-15",
    kind: "improved",
    title: "A shorter start on your home page",
    body: "Your home page now leads with the tool types most people start with. All tools opens every type, grouped so related ones sit together.",
  },
  {
    date: "2026-09-15",
    kind: "improved",
    title: "Clearer signup and a short setup",
    body: "After creating an account you now see exactly where the confirmation email went, with a way to resend it. Setup then asks a few quick questions so we can point you at the right tools.",
  },
  {
    date: "2026-09-15",
    kind: "improved",
    title: "Tool types explained on the homepage",
    body: "The directory section on the homepage now gives every tool type a one-line description, so you can tell an agent from a CLI before you click.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "Plugin cards say where they work",
    body: "Plugin cards now show which editors each plugin works in and whether you can use your own API key or local models. Each plugin's page lists its free plan, starting price, models and how to install it. Continue is marked as no longer updated, since Cursor acquired it.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "MCP servers, explained",
    body: "The MCP Servers category now opens with a plain-English guide to what an MCP server is, remote versus local servers, and how to use them safely. Cards show whether a server is official, where it runs and how you sign in, and each server's page gives the address or command to add it and what your agent can do with it.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "Skill cards say who made them and where they work",
    body: "Skill cards now show when a skill is official, the stack it is for, and when it only works in coding agents rather than Claude.ai or ChatGPT. Each skill's page lists its category, where it works, who made it, when to use it and anything it needs, such as an AWS account.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "Agents, explained",
    body: "The Agents category now opens with a plain-English guide to what an AI agent is, the three kinds, and which one you need. Cloud agents Devin, Jules and GitHub Copilot's coding agent join, along with the OpenAI Agents SDK, LangGraph, CrewAI, Mastra, Google ADK and Microsoft Agent Framework. Each agent's page says what it is, whether you need to code, what it costs and what you get back.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "CLI cards say what each tool is",
    body: "CLI cards now show pricing, whether a tool is a coding agent or a skills manager, and whether it runs your own API key or local models. Each CLI's page lists how to install it, what it costs to use, its models and the agents it works with.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "Seven more IDEs, with useful tags",
    body: "Google Antigravity, Kiro, Zed, Trae, IntelliJ IDEA, Android Studio and Xcode join the IDEs category. IDE cards now show pricing and what sets each apart, such as whether it is built on VS Code or JetBrains and whether you can use your own API key or local models. Each IDE's page lists its free plan, starting price, models and what it is best for.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "App Builder cards say what each builder makes",
    body: "App Builder cards now show pricing and what each builder makes, such as web apps, mobile apps or websites, and whether you can take the code with you. Each builder's page lists its free plan, starting price, the code it writes, its backend, hosting and custom domains. Mocha is removed, as it shut down on 1 August.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "Hosting cards say what each host runs",
    body: "Hosting cards now show pricing, free trials and what each host runs, such as VPS, containers, static sites, Next.js or email. Each host's page lists its free plan, starting price, frameworks, databases, domains and email hosting. Tag filters on a category page only offer tags that category uses.",
  },
  {
    date: "2026-09-14",
    kind: "improved",
    title: "App builders on the homepage",
    body: "The homepage now introduces App Builders, the tools that turn a description into a working app, with three to try. Signed in, they sit in the side rail beside Trending tools.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "Hosting category",
    feature: true,
    body: "A new directory category for putting what you build online. Vercel moves into it, joined by Netlify, Cloudflare Workers, GitHub Pages, Hostinger, Firebase Hosting, Render, Railway, Fly.io, DigitalOcean App Platform and AWS Amplify. ChatGPT Sites joins App Builders.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "Five skills in every category",
    body: "Every skill category now has five to choose from, including the official Supabase skill, Emil Kowalski's design engineering, Superpowers' planning and verification skills, and AWS, Azure and Cloudflare deployment skills. Skills built for one stack say so up front.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "App Builders category",
    feature: true,
    body: "A new directory category for tools that build an app or website from a description. Lovable and Replit move into it, joined by Bolt, Base44, v0, Figma Make, Google AI Studio, Emergent, Mocha, Rork, Bubble, FlutterFlow, Softr, Relume, Framer, Webflow and Durable.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "More skills in every category",
    body: "Every skill category now has three to choose from, including Anthropic's Frontend Design, the official shadcn/ui and FastAPI skills, Cloudflare's Wrangler and security audit, and Superpowers' test-driven development and systematic debugging.",
  },
  {
    date: "2026-09-14",
    kind: "added",
    title: "A skill in every category",
    body: "The Skills page now has at least one skill in every category, from Vercel's React Best Practices and Supabase's Postgres rules to Trail of Bits' security review and an SEO audit.",
  },
  {
    date: "2026-09-13",
    kind: "improved",
    title: "Filter skills, install them anywhere, download them",
    body: "The Skills page filters by category, by the agent you use and by who made each skill. Every skill page now has install steps for Claude Code, Claude.ai, ChatGPT, Codex, Cursor, GitHub Copilot, Antigravity and Gemini CLI, plus a ZIP download. The Skills page also links to marketplaces where you can sell skills you write.",
  },
  {
    date: "2026-09-13",
    kind: "improved",
    title: "Skills on the homepage",
    body: "The homepage now points to the Skills page, with the most installed skills up front. Signed in, they sit beside Trending tools, and Skills joins the hubs row.",
  },
  {
    date: "2026-09-13",
    kind: "added",
    title: "A home for agent skills",
    feature: true,
    body: "The new Skills page ranks skills by real installs, and each skill's page now shows its install command, GitHub stars, independent security checks and the files inside. It also lists the package managers, directories and guides for going further.",
  },
  {
    date: "2026-09-12",
    kind: "improved",
    title: "Wizards are now Walkthroughs",
    body: "The guided builds are called walkthroughs everywhere now, which is what the homepage already called them. Old /wizards links still work and land in the right place.",
  },
  {
    date: "2026-09-11",
    kind: "improved",
    title: "A clearer homepage",
    body: "The homepage now says plainly what Viberation is for, shows how it works in three steps, and answers the common questions — starting with whether you need to code (you don't).",
  },
  {
    date: "2026-09-11",
    kind: "added",
    title: "Save a single model",
    body: "On a model family page like Gemini or Claude you can now save the exact model you are looking at, as well as the whole family. Saved models show up in your bookmarks and open straight to that model.",
  },
  {
    date: "2026-09-11",
    kind: "added",
    title: "Starter prompts on model pages",
    body: "Claude, GPT and Gemini pages now have starter prompts to copy — for planning, context files, design and debugging — and tool pages link to the walkthroughs and Learn reading that cover them.",
  },
  {
    date: "2026-09-11",
    kind: "added",
    title: "GPT and 24 new tools in the directory",
    body: "GPT now has its own model page with live specs, and the directory adds the apps, MCP servers and skills people pair with Claude, GPT and Gemini — from Codex, Gemini CLI and Devin Desktop (formerly Windsurf) to the GitHub, Linear and Notion MCP servers.",
  },
  {
    date: "2026-09-11",
    kind: "added",
    title: "See what a tool works with",
    body: "Tool pages now show where you can use a tool and what pairs well with it — Claude links to Claude Code, Cursor, the Supabase MCP server and more — and each linked page shows what it works with in return.",
  },
  {
    date: "2026-09-11",
    kind: "improved",
    title: "Model families that help you choose",
    body: "Model pages now list every model in a family — each Claude, GPT or Gemini, newest first — with live cost, memory, what it can read and do, how it scores at coding, and uptime. Providers, limits and benchmarks sit one click away under Advanced details.",
  },
  {
    date: "2026-09-11",
    kind: "fixed",
    title: "Header fits on phones and tablets",
    body: "The header no longer pushes the page sideways on smaller screens. The colour mode switch now lives in the menu there.",
  },
  {
    date: "2026-09-11",
    kind: "added",
    title: "Testimonials",
    body: "The homepage can now carry quotes from real people, managed in the staff area. Until there are any, it keeps describing who the product is for instead.",
  },
  {
    date: "2026-09-11",
    kind: "improved",
    title: "Homepage polish and a full-screen menu",
    body: "The redesigned homepage got a pass for spacing, weight and buttons, and the hamburger now opens a full-screen menu with the whole navigation in it.",
  },
  {
    date: "2026-09-10",
    kind: "added",
    title: "Redesigned homepage",
    body: "A new layout for the signed-out homepage: a split hero with a live look at the directory, a category index with real counts, and a clearer route into the Learn hub and the walkthrough.",
  },
  {
    date: "2026-09-10",
    kind: "fixed",
    title: "Dark mode contrast",
    body: "Small text in the brand blue was below the accessibility contrast bar in dark mode. The blue was lifted and button labels adjusted to match.",
  },
  {
    date: "2026-09-05",
    kind: "improved",
    title: "Friendlier error pages",
    body: "Pages that go wrong, and addresses that do not exist, now explain themselves instead of showing a blank default.",
  },
  {
    date: "2026-09-04",
    kind: "added",
    title: "A starter set after onboarding",
    body: "Finishing onboarding now ends on three tools and a collection chosen for the level you picked, rather than an empty feed.",
  },
  {
    date: "2026-09-04",
    kind: "added",
    title: "Learn hub pillars",
    body: "Articles and guides are filed into six sections — fundamentals, context engineering, prompt engineering, tool reviews, walkthroughs and the founder playbook — and the hub can be filtered by them.",
  },
  {
    date: "2026-09-04",
    kind: "added",
    title: "Platform and best-for on tool pages",
    body: "Tool pages say which platforms a tool runs on and which experience level it suits, where that is actually known.",
  },
  {
    date: "2026-09-03",
    kind: "added",
    title: "Newsletter signup",
    body: "A weekly email you can subscribe to from the homepage, with an unsubscribe link in every send.",
  },
  {
    date: "2026-09-03",
    kind: "added",
    title: "Filter the directory by pricing",
    body: "The tools directory can be narrowed to free or paid, read from each tool's stated pricing rather than guessed from a tag.",
  },
] as const;

/** Newest first, then by title so same-day entries have a stable order. */
export function sortedChangelog(
  entries: readonly ChangelogEntry[] = CHANGELOG,
): ChangelogEntry[] {
  return [...entries].sort(
    (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title),
  );
}

/**
 * Entries grouped under their date, newest date first.
 *
 * Returns an array rather than an object: object key order is only
 * insertion-ordered for non-integer keys, and "2026-09-11" is close enough to
 * looking numeric that relying on that is a trap not worth setting.
 */
export function changelogByDate(
  entries: readonly ChangelogEntry[] = CHANGELOG,
): { date: string; entries: ChangelogEntry[] }[] {
  const groups: { date: string; entries: ChangelogEntry[] }[] = [];

  for (const entry of sortedChangelog(entries)) {
    const last = groups[groups.length - 1];
    if (last && last.date === entry.date) {
      last.entries.push(entry);
    } else {
      groups.push({ date: entry.date, entries: [entry] });
    }
  }
  return groups;
}

/** "11 September 2026". Fixed locale so server and client agree. */
export function formatChangelogDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
